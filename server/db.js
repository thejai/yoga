import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomInt } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const LINK_COOLDOWN = 10 * 60e3;
const SLOT = '((s.starts_at/60000+330)%1440)'; // start time as minutes after midnight, India time

export function openDb(dir) {
  if (dir !== ':memory:') mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(dir === ':memory:' ? dir : join(dir, 'alder.db'));
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS sessions(id INTEGER PRIMARY KEY, title TEXT NOT NULL, video TEXT NOT NULL, starts_at INTEGER NOT NULL, ends_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS people(
      id TEXT PRIMARY KEY, phone TEXT NOT NULL UNIQUE, name TEXT NOT NULL, live_key TEXT NOT NULL, referred_by TEXT,
      created_at INTEGER NOT NULL, verified_at INTEGER, session_id INTEGER REFERENCES sessions(id) ON DELETE SET NULL,
      links_sent_at INTEGER, links_tries INTEGER NOT NULL DEFAULT 0, last_error TEXT);
    CREATE INDEX IF NOT EXISTS people_ref ON people(referred_by);
    CREATE TABLE IF NOT EXISTS bookings(
      person TEXT NOT NULL REFERENCES people(id) ON DELETE CASCADE, session INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL, invited_at INTEGER, tries INTEGER NOT NULL DEFAULT 0, attended_at INTEGER, PRIMARY KEY(person, session));
    CREATE TABLE IF NOT EXISTS reminders(
      person TEXT NOT NULL REFERENCES people(id) ON DELETE CASCADE, session INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
      minutes INTEGER NOT NULL, tries INTEGER NOT NULL DEFAULT 0, sent_at INTEGER, PRIMARY KEY(person, session, minutes));
    CREATE TABLE IF NOT EXISTS unmatched(phone TEXT PRIMARY KEY, name TEXT, at INTEGER NOT NULL);`);
  // Columns added after the first release
  for (const [t, c, type] of [['people', 'slot', 'INTEGER'], ['sessions', 'trainer', "TEXT NOT NULL DEFAULT ''"], ['bookings', 'followed_at', 'INTEGER'], ['bookings', 'follow_tries', 'INTEGER NOT NULL DEFAULT 0']]) if (!db.prepare(`SELECT 1 FROM pragma_table_info('${t}') WHERE name=?`).get(c)) db.exec(`ALTER TABLE ${t} ADD COLUMN ${c} ${type}`);
  const q = {}, sql = s => q[s] ??= db.prepare(s);
  const person = id => sql('SELECT * FROM people WHERE id=?').get(id);

  // Internal ID: first name plus a random number, e.g. PRIYA-4821
  function newId(name) {
    const base = name.normalize('NFKD').replace(/\p{M}/gu, '').split(/\s+/)[0].replace(/[^a-z]/gi, '').toUpperCase().slice(0, 12) || 'YOGA';
    for (let i = 0; ; i++) { const id = `${base}-${i < 20 ? randomInt(1000, 10000) : randomInt(100000, 1000000)}`; if (!person(id)) return id }
  }
  // Give every verified person without a session the next one that has not ended, at the time they chose if they chose one
  const assign = now => {
    sql(`UPDATE people SET session_id=(SELECT s.id FROM sessions s WHERE s.ends_at>? AND (people.slot IS NULL OR people.slot=${SLOT}) ORDER BY s.starts_at LIMIT 1) WHERE verified_at IS NOT NULL AND session_id IS NULL`).run(now);
    sql('INSERT OR IGNORE INTO bookings(person,session,created_at) SELECT id,session_id,? FROM people WHERE session_id IS NOT NULL').run(now);
  };

  return {
    raw: db, person, assign,
    byPhone: p => sql('SELECT * FROM people WHERE phone=?').get(p),
    // One record per phone number. Registering again keeps the first record.
    register({ name, phone, ref }, now = Date.now()) {
      const old = this.byPhone(phone); if (old) return old;
      const id = newId(name), from = ref && person(ref) ? ref : null;
      sql('INSERT INTO people(id,phone,name,live_key,referred_by,created_at) VALUES(?,?,?,?,?,?)').run(id, phone, name, randomBytes(6).toString('hex'), from, now);
      return person(id);
    },
    verify(phone, waName, now = Date.now()) {
      const p = this.byPhone(phone);
      if (!p) { sql('INSERT INTO unmatched VALUES(?,?,?) ON CONFLICT(phone) DO UPDATE SET at=excluded.at').run(phone, waName || null, now); return null }
      sql('UPDATE people SET verified_at=COALESCE(verified_at,?) WHERE id=?').run(now, p.id);
      if (!p.links_sent_at || now - p.links_sent_at > LINK_COOLDOWN) sql('UPDATE people SET links_sent_at=NULL, links_tries=0 WHERE id=?').run(p.id);
      sql('UPDATE people SET session_id=NULL WHERE id=? AND session_id IN (SELECT id FROM sessions WHERE ends_at<=?)').run(p.id, now); // their class is over: offer the next one
      sql('DELETE FROM unmatched WHERE phone=?').run(phone);
      assign(now); return person(p.id);
    },
    // slot: minutes after midnight, India time. Without a session at that time yet, they join the first one that is added.
    choose(p, slot, now = Date.now()) {
      const s = sql(`SELECT s.id FROM sessions s WHERE s.ends_at>? AND ${SLOT}=? ORDER BY s.starts_at LIMIT 1`).get(now, slot);
      sql('UPDATE people SET slot=?, session_id=? WHERE id=?').run(slot, s?.id ?? null, p.id);
      sql('DELETE FROM bookings WHERE person=? AND session IS NOT ? AND attended_at IS NULL AND session IN (SELECT id FROM sessions WHERE ends_at>?)').run(p.id, s?.id ?? null, now);
      assign(now); if (s) sql('UPDATE bookings SET invited_at=COALESCE(invited_at,?) WHERE person=? AND session=?').run(now, p.id, s.id); // the bot shows it to them
      return person(p.id);
    },
    byLiveToken(t) { const m = /^(.+)-([0-9a-f]{12})$/.exec(t), p = m && person(m[1]); return p && p.live_key === m[2] ? p : null },
    session: id => id ? sql('SELECT * FROM sessions WHERE id=?').get(id) : undefined,
    sessions: () => sql('SELECT s.*, (SELECT COUNT(*) FROM bookings WHERE session=s.id) people, (SELECT COUNT(invited_at) FROM bookings WHERE session=s.id) invited, (SELECT COUNT(attended_at) FROM bookings WHERE session=s.id) joined, (SELECT COUNT(followed_at) FROM bookings WHERE session=s.id) followed FROM sessions s ORDER BY starts_at DESC').all(),
    // everyone: also move people whose last session has finished into this one
    // all: book every verified person, whatever time they chose. They keep the class they already have.
    addSession(s, now = Date.now(), everyone = false, all = false) {
      const id = sql('INSERT INTO sessions(title,video,starts_at,ends_at,trainer) VALUES(?,?,?,?,?)').run(s.title, s.video, s.starts_at, s.ends_at, s.trainer || '').lastInsertRowid;
      if (everyone) sql(`UPDATE people SET session_id=? WHERE verified_at IS NOT NULL AND session_id IN (SELECT id FROM sessions WHERE ends_at<=?) AND (slot IS NULL OR slot=(SELECT ${SLOT} FROM sessions s WHERE s.id=?))`).run(id, now, id);
      assign(now);
      if (all) sql('INSERT OR IGNORE INTO bookings(person,session,created_at) SELECT id,?,? FROM people WHERE verified_at IS NOT NULL').run(id, now);
    },
    // The next class they are booked in. early: a class that opens this soon (ms) counts as open, and the latest open one wins.
    current: (p, now, early = 0) => sql('SELECT s.* FROM bookings b JOIN sessions s ON s.id=b.session WHERE b.person=? AND s.ends_at>? ORDER BY CASE WHEN s.starts_at<=? THEN -s.starts_at ELSE s.starts_at END LIMIT 1').get(p.id, now, now + early),
    last: p => sql('SELECT s.* FROM bookings b JOIN sessions s ON s.id=b.session WHERE b.person=? ORDER BY s.starts_at DESC LIMIT 1').get(p.id),
    // Send the session message again to everyone in it, including people whose earlier messages failed
    resend(id) {
      sql('UPDATE bookings SET invited_at=NULL, tries=0 WHERE session=?').run(id);
      sql('UPDATE people SET links_tries=0 WHERE session_id=? AND links_sent_at IS NULL').run(id);
    },
    hadClass: (p, now) => !!sql('SELECT 1 FROM bookings b JOIN sessions s ON s.id=b.session WHERE b.person=? AND s.ends_at<=?').get(p.id, now),
    wasInvited: p => !!(p.session_id && sql('SELECT 1 FROM bookings WHERE person=? AND session=? AND invited_at IS NOT NULL').get(p.id, p.session_id)),
    setVideo: (id, video) => sql('UPDATE sessions SET video=? WHERE id=?').run(video, id),
    deleteSession(id, now = Date.now()) { sql('DELETE FROM sessions WHERE id=?').run(id); assign(now) },
    deletePerson: id => sql('DELETE FROM people WHERE id=?').run(id),
    attended: (p, session, now = Date.now()) => sql('UPDATE bookings SET attended_at=COALESCE(attended_at,?) WHERE person=? AND session=?').run(now, p.id, session),
    // A referral counts once the friend has verified
    referrals: id => sql('SELECT COUNT(*) n FROM people WHERE referred_by=? AND verified_at IS NOT NULL').get(id).n,
    people: (now = Date.now()) => sql('SELECT p.*, s.title session_title, s.starts_at session_at, s.ends_at session_end, (SELECT COUNT(*) FROM bookings b JOIN sessions x ON x.id=b.session WHERE b.person=p.id AND x.ends_at<=?) classes, (SELECT COUNT(b.attended_at) FROM bookings b JOIN sessions x ON x.id=b.session WHERE b.person=p.id AND x.ends_at<=?) classes_joined, (SELECT attended_at FROM bookings WHERE person=p.id AND session=s.id) attended_at, (SELECT COUNT(*) FROM people r WHERE r.referred_by=p.id AND r.verified_at IS NOT NULL) referrals FROM people p LEFT JOIN sessions s ON s.id=COALESCE((SELECT b.session FROM bookings b JOIN sessions x ON x.id=b.session WHERE b.person=p.id AND x.ends_at>? ORDER BY x.starts_at LIMIT 1), (SELECT b.session FROM bookings b JOIN sessions x ON x.id=b.session WHERE b.person=p.id ORDER BY x.starts_at DESC LIMIT 1)) ORDER BY p.created_at DESC').all(now, now, now),
    unmatched: () => sql('SELECT * FROM unmatched ORDER BY at DESC').all(),
    linksDue: () => sql('SELECT * FROM people WHERE verified_at IS NOT NULL AND links_sent_at IS NULL AND links_tries<5').all(),
    linksResult(p, now, err) {
      if (err) return sql('UPDATE people SET links_tries=links_tries+1, last_error=? WHERE id=?').run(err, p.id);
      sql('UPDATE people SET links_sent_at=?, last_error=NULL WHERE id=?').run(now, p.id);
      if (p.session_id) sql('UPDATE bookings SET invited_at=? WHERE person=? AND session=?').run(now, p.id, p.session_id); // that message included the session time
    },
    // People put in a session after they got their first message
    // waited: also people whose first message never went out, once they have waited this long (ms)
    invitesDue: (now, waited = Infinity) => sql('SELECT p.*, b.session booked, s.starts_at class_at FROM bookings b JOIN people p ON p.id=b.person JOIN sessions s ON s.id=b.session WHERE b.invited_at IS NULL AND b.tries<5 AND (p.links_sent_at IS NOT NULL OR b.created_at<=?) AND s.starts_at>?').all(waited === Infinity ? -1 : now - waited, now),
    inviteResult(p, now, err) {
      sql('UPDATE bookings SET tries=tries+1, invited_at=? WHERE person=? AND session=?').run(err ? null : now, p.id, p.booked);
      sql('UPDATE people SET last_error=? WHERE id=?').run(err || null, p.id);
    },
    // After a class: people who opened it (joined) or who were sent the link and didn't. Only for a few hours, so old classes never get a message.
    followUpsDue: (joined, now) => sql(`SELECT p.*, b.session booked, s.title class_title, s.starts_at class_at FROM bookings b JOIN people p ON p.id=b.person JOIN sessions s ON s.id=b.session WHERE s.ends_at<=? AND s.ends_at>? AND b.followed_at IS NULL AND b.follow_tries<3 AND ${joined ? 'b.attended_at IS NOT NULL' : 'b.attended_at IS NULL AND b.invited_at IS NOT NULL'}`).all(now, now - 3 * 3600e3),
    followUpResult(p, now, err) {
      sql('UPDATE bookings SET follow_tries=follow_tries+1, followed_at=? WHERE person=? AND session=?').run(err ? null : now, p.id, p.booked);
      sql('UPDATE people SET last_error=? WHERE id=?').run(err || null, p.id);
    },
    // For each session about to start, only the most recent reminder that is due, so a restart never sends a backlog.
    remindersDue(minutes, now) {
      const out = [];
      for (const s of sql('SELECT * FROM sessions WHERE starts_at>? AND starts_at<=?').all(now, now + Math.max(...minutes) * 60e3)) {
        const m = Math.min(...minutes.filter(x => s.starts_at - x * 60e3 <= now)), due = s.starts_at - m * 60e3;
        for (const p of sql(`SELECT p.* FROM people p JOIN bookings b ON b.person=p.id LEFT JOIN reminders r ON r.person=p.id AND r.session=b.session AND r.minutes=? WHERE b.session=? AND b.created_at<? AND r.sent_at IS NULL AND COALESCE(r.tries,0)<3`).all(m, s.id, due)) out.push({ person: p, session: s, minutes: m });
      }
      return out;
    },
    reminderResult({ person: p, session: s, minutes: m }, now, err) {
      sql('INSERT INTO reminders(person,session,minutes,tries,sent_at) VALUES(?,?,?,1,?) ON CONFLICT DO UPDATE SET tries=tries+1, sent_at=excluded.sent_at').run(p.id, s.id, m, err ? null : now);
      sql('UPDATE people SET last_error=? WHERE id=?').run(err || null, p.id);
    }
  };
}
