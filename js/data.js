// Change the brand name here. It updates everywhere on the site.
const BRAND = 'Alder';

// WhatsApp opens to this number, with this message already typed, when someone submits their phone number.
// Country code first, digits only.
const WHATSAPP = { number: '919870140021', text: 'verify' };

const TEACHERS = [
  { id: 'anil', name: 'Anil Chopra', role: 'Yoga and strength', tone: 'moss', line: 'Teaches slowly and explains every pose before you try it.',
    bio: ['Anil starts every class sitting down. You get a few minutes to breathe and warm up your joints, and then the standing poses come in one at a time. He shows each one himself, along with an easier way to do it.',
          'If something hurts or feels wrong, tell him. He would much rather change the pose than have you push through it.'],
    good: ['You are new to yoga and want clear instructions', 'You want to get stronger as well as looser', 'You run, lift or play a sport and feel stiff afterwards'] },
  { id: 'claire', name: 'Claire Bennett', role: 'Face yoga, breathing and recovery', tone: 'sand', line: 'Quieter classes for tired days and busy heads.',
    bio: ['Claire’s classes are the gentle ones. Most of the time you are sitting or lying down, often with a cushion or a folded blanket under you.',
          'She gives you plenty of time to settle into each position, and she will tell you when it is fine to do less.'],
    good: ['You find it hard to switch off in the evening', 'You are getting back to exercise after a break', 'You would like to learn breathing and meditation'] }
];

const PROGRAMS = [
  { id: 'everyday', name: 'Everyday Yoga', img: 'everyday', pos: '50% 60%', t: 'anil', level: 'All levels', short: 'A full-body class you can come back to day after day.',
    long: 'We warm up the joints, work through standing and seated poses, and finish lying down. The focus changes from class to class, so your hips might get the attention one day and your shoulders the next. Every pose is shown with an easier version.',
    points: ['Good for complete beginners', 'Strength, stretching and breathing in one class', 'A mat and a little floor space is all you need'], work: ['Hips', 'Shoulders and neck', 'Balance', 'Legs', 'Gentle twists', 'Rest'] },
  { id: 'strength', name: 'Everyday Strength', img: 'plank', alt: 'warriors', t: 'anil', level: 'All levels', short: 'Strength training with your own body weight.',
    long: 'Planks, lunges, squats and slow push-ups, done with control. There is no jumping and no equipment. If a move is too hard you can put your knees down, and if it is too easy Anil will show you how to make it harder.',
    points: ['No weights or machines', 'No jumping, so it is quiet for the neighbors too', 'Easier and harder options for each move'], work: ['Core', 'Legs and glutes', 'Arms, chest and back'] },
  { id: 'release', name: 'Pressure Point Release', img: 'hands', t: 'claire', level: 'Gentle', short: 'Self-massage for your neck, hands, hips and feet.',
    long: 'You use your fingertips and a rolled towel to press and massage the areas that tend to get tight. The points we use come from marma, a tradition within Ayurveda. We teach it as a way to relax. It does not diagnose or treat any medical condition.',
    points: ['You control how hard you press', 'Nice after a flight or a long day at a desk', 'All you need is a towel'], work: ['Neck and jaw', 'Hands and forearms', 'Hips and feet'] },
  { id: 'face', name: 'Face Yoga', img: 'face', t: 'claire', level: 'All levels', short: 'Easy movements and light massage for the face and neck.',
    long: 'Many of us clench our jaw or frown at a screen without noticing. In this class you slowly work the muscles of the forehead, eyes, cheeks and jaw, then let them go. We will not promise you a younger face, because research on facial exercise is still small and early. What you get is a short break and a softer jaw.',
    points: ['You can do it sitting at a desk', 'Wash your hands first', 'Skip it if your skin is irritated or healing'], work: ['Jaw and neck', 'Forehead and eyes', 'Cheeks'] },
  { id: 'intermediate', name: 'Intermediate Yoga', img: 'river', pos: '52% 50%', t: 'anil', level: 'Some experience', short: 'Backbends, arm balances and longer sequences.',
    long: 'This class is for people who already know the basic poses. Each session builds up to one harder pose, with plenty of preparation before it and time to come down after. Headstands and other upside-down poses are not for beginners, so we only teach them once you are ready, and you can always choose something else.',
    points: ['One main pose per class', 'Join after you are comfortable with the basics', 'Not suitable with some neck, eye or blood pressure conditions'], work: ['Backbends', 'Arm balances', 'Deeper hip poses', 'Upside-down poses'] },
  { id: 'mudra', name: 'Mudra and Breathing', img: 'mudra', t: 'claire', level: 'All levels', short: 'Hand positions, slow breathing and sitting quietly.',
    long: 'Mudras are the hand positions you often see in meditation. Here they give your hands and your attention somewhere to rest while you practice slow breathing. You can sit on the floor, on a sofa or on a chair.',
    points: ['Seated the whole time', 'Easy to repeat on your own', 'A simple way to start meditating'], work: ['Slow breathing', 'Longer exhales', 'Alternate-nostril breathing', 'Quiet sitting'] },
  { id: 'digest', name: 'Gentle Evening Yoga', img: 'porch', t: 'claire', level: 'Gentle', short: 'Soft twists, forward folds and slow belly breathing.',
    long: 'A calm class for the end of the day. We do easy twists, supported forward folds and slow breathing into the belly. It is a comfortable way to unwind after dinner once your food has settled. It is not a cleanse or a detox, and we would not call it one.',
    points: ['Leave a couple of hours after a big meal', 'Cushions and blankets welcome', 'Easy to follow with bed straight after'], work: ['Seated folds', 'Easy twists', 'Belly breathing'] }
];
const INCLUDED = ['release', 'strength', 'face', 'intermediate', 'mudra', 'digest'];

const BENEFITS = [
  { name: 'Flexibility', img: 'eagle', pos: '50% 38%', text: 'Sit less stiffly, reach further and move more easily.' },
  { name: 'Strength', img: 'handstand', pos: '50% 78%', text: 'Holding your own body weight is hard work, and it adds up.' },
  { name: 'Calm', img: 'fieldman', pos: '50% 40%', text: 'Slow breathing gives you a break from a busy day.' },
  { name: 'Balance', img: 'summit', pos: '50% 78%', text: 'You practice it on two feet first, then on one.' }
];

const STEPS = [
  { name: 'Join us', img: 'group', pos: '50% 60%', text: 'Your first live yoga session is free. You don’t need any experience, and we don’t ask for payment details.' },
  { name: 'Share your number', img: 'mats', text: 'Leave your phone number in the box at the top of this page. That’s the only thing we need from you.' },
  { name: 'We’ll connect with you', img: 'garden', pos: '45% 40%', text: 'We’ll confirm that we have your number and let you know when we can schedule your session.' }
];

const RING = ['field', 'drops', 'pair', 'hill', 'forestman', 'mist'];

// Each step: name, seconds, instruction, pose drawing
const PRACTICES = [
  { id: 'wake', name: 'Wake up slowly', text: 'Standing poses to start the day.', pic: 'reach', steps: [['Stand and reach', 25, 'Stand with your feet hip-width apart. Lift both arms and take three slow breaths.', 'reach'], ['Fold forward', 30, 'Bend your knees as much as you like and let your head hang.', 'fold'], ['Halfway lift', 20, 'Hands on your shins, back long, eyes on the floor ahead of you.', 'half'], ['Warrior two, right side', 40, 'Step your feet wide. Bend your right knee over your ankle and hold your arms level.', 'warrior'], ['Warrior two, left side', 40, 'Same again with your left knee bent.', 'warriorL'], ['Stand still', 25, 'Arms by your sides. Take a few normal breaths.', 'stand']] },
  { id: 'open', name: 'Loosen your hips and back', text: 'For stiff mornings and long drives.', pic: 'cat', steps: [['Cat and cow', 50, 'On your hands and knees. Breathe in and drop your belly, breathe out and round your back.', 'cat'], ['Low lunge, right foot forward', 45, 'Back knee down on something soft. Let your hips sink forward.', 'lunge'], ['Low lunge, left foot forward', 45, 'Change sides. One side is often tighter than the other.', 'lungeL'], ['Side bend, right', 35, 'Sit comfortably. One hand on the floor, the other arm over your ear.', 'side'], ['Side bend, left', 35, 'Keep both hips on the floor.', 'sideL'], ['Child’s pose', 50, 'Sit your hips back toward your heels and rest your forehead down.', 'child']] },
  { id: 'strong', name: 'A short strength set', text: 'Planks and holds, with rests.', pic: 'plank', steps: [['High plank', 30, 'Hands under your shoulders. Put your knees down any time you need to.', 'plank'], ['Child’s pose', 25, 'Rest and breathe.', 'child'], ['Chair pose', 35, 'Bend your knees and sit back as if there were a chair behind you.', 'chair'], ['Side plank, right', 25, 'Bottom knee down is fine. Reach your top arm up.', 'splank'], ['Side plank, left', 25, 'Same on the other side.', 'splankL'], ['High plank', 30, 'Last one.', 'plank'], ['Lie flat', 60, 'Lie on your back and rest.', 'lie']] },
  { id: 'calm', name: 'Slow breathing', text: 'In for four, out for six.', pic: 'sit', breath: true, steps: [['Get comfortable', 15, 'Sit upright on the floor or on a chair. Breathe normally.', 'sit'], ['In for four, out for six', 120, 'Follow the circle. If you feel light-headed, stop and breathe normally.', 'sit'], ['Finish', 20, 'Stop counting and sit quietly for a moment.', 'sit']] },
  { id: 'sleep', name: 'Before bed', text: 'All of it on the floor.', pic: 'legs', steps: [['Sit and fold', 45, 'Legs out in front, knees soft, a pillow on your lap to lean on.', 'sfold'], ['Lying twist, right', 45, 'On your back, let both knees fall to the right.', 'ltwist'], ['Lying twist, left', 45, 'Slowly bring them over to the left.', 'ltwistL'], ['Legs up the wall', 90, 'Lie with your legs resting up a wall, or on the edge of the bed.', 'legs'], ['Lie still', 75, 'Let your arms and legs go heavy.', 'lie']] },
  { id: 'desk', name: 'At your desk', text: 'You can stay in your chair.', pic: 'cseat', steps: [['Reach up', 25, 'Link your fingers and press your palms toward the ceiling.', 'creach'], ['Lean right, then left', 40, 'Two slow breaths on each side.', 'creach'], ['Turn to each side', 40, 'Hold the back of the chair and turn gently. Change halfway.', 'cseat'], ['Tilt your head', 35, 'Ear toward shoulder, then chin to chest, then the other ear.', 'cseat'], ['Straighten each leg', 40, 'Lift one foot, hold for three breaths, then change legs.', 'cleg']] }
];

const NCCIH = '<a href="https://www.nccih.nih.gov/health/yoga-effectiveness-and-safety" target="_blank" rel="noopener">National Center for Complementary and Integrative Health</a>';

const ARTICLES = [
  { id: 'habit', cat: 'Habits', title: 'How long does it take to make yoga a habit?', img: 'downdog', mins: 4, by: 'anil', dek: 'Longer than three weeks for most people. Here is what the research found and how to use it.',
    body: ['People often say it takes 21 days to form a habit. It’s an easy number to remember, but it isn’t what researchers found when they tested it.',
      ['h', 'What the study found'],
      'In 2009 a team at University College London, led by Phillippa Lally, followed 96 people who were each trying to add one new healthy behavior to their day. It took <a href="https://www.ucl.ac.uk/news/2009/aug/how-long-does-it-take-form-habit" target="_blank" rel="noopener">66 days on average</a> before the behavior felt automatic. For some it was as short as 18 days. For the slowest, the researchers estimated 254.',
      'So if you’ve been doing yoga for a month and still have to talk yourself into it, that’s normal. Give it more time.',
      ['h', 'Missing a day is fine'],
      'The same study found that skipping one day made no real difference. People who were very inconsistent didn’t form the habit, though. If you miss a class, go to the next one and don’t worry about it.',
      ['h', 'Tie it to something you already do'],
      'Lally’s advice is to decide exactly what you’ll do and when, and then keep to it. It helps to connect the new habit to a regular part of your day. “After lunch” works even if you eat at a different time each day.',
      'Some examples:',
      ['l', ['After I brush my teeth, I do two minutes of stretching.', 'When I close my laptop, I roll out my mat.', 'Before I shower, I hold a plank for five breaths.']],
      ['h', 'Start smaller than you think you should'],
      'A full class every day is a lot to ask of yourself in the first week. Ten minutes is enough. What you’re practicing at the beginning is turning up, and that’s much easier when the class is short.',
      'Leave your mat somewhere you’ll see it. Pick one time of day and stick with it for a couple of weeks before you decide it doesn’t suit you.'],
    src: [['UCL News: How long does it take to form a habit?', 'https://www.ucl.ac.uk/news/2009/aug/how-long-does-it-take-form-habit'], ['British Psychological Society: How to form a habit', 'https://bps.org.uk/research-digest/how-form-habit']] },
  { id: 'back', cat: 'Back pain', title: 'Can yoga help with lower back pain?', img: 'child', mins: 5, by: 'claire', dek: 'For many people it helps a little. Here is what the evidence says, what to try and when to see a doctor.',
    body: ['If your lower back is sore, you may be wondering whether yoga is a good idea. It may help, though the effect is usually modest, and you should get some kinds of back pain checked before you exercise at all.',
      ['h', 'What the research says'],
      'A 2022 review looked at 21 studies with 2,223 people. Those who did yoga had slightly less pain and slightly better movement than people who did no exercise, but the difference was small enough that some wouldn’t notice it. The ' + NCCIH + ' also reports that yoga works about as well as other kinds of exercise for back pain.',
      'In 2017 the American College of Physicians <a href="https://www.nccih.nih.gov/health/providers/digest/yoga-for-pain-science" target="_blank" rel="noopener">recommended yoga</a> as one of several things to try first for long-lasting low back pain, before medication. It also noted that the evidence for yoga was low quality.',
      ['h', 'Keep moving if you can'],
      'Britain’s National Health Service says back pain <a href="https://www.nhs.uk/conditions/back-pain/" target="_blank" rel="noopener">usually improves within a few weeks</a>. Its advice is to stay active, carry on with your day as far as you can and avoid long periods in bed.',
      ['h', 'Four gentle poses to try'],
      ['l', ['<b>Cat and cow.</b> On your hands and knees, slowly round your back and then let it dip. Do this for about a minute.', '<b>Child’s pose.</b> Kneel, sit back toward your heels and rest your forehead on the floor or a cushion.', '<b>Bridge.</b> Lie on your back with your knees bent and lift your hips a little. Hold for a few breaths and lower slowly.', '<b>Knees to chest.</b> Lie on your back and hug your knees in.']],
      'Move slowly and stay where it feels comfortable. If a pose makes the pain worse, stop.',
      ['h', 'When to get help'],
      'Go to the emergency room or call 112 if you have back pain along with any of these:',
      ['l', ['Pain, tingling, weakness or numbness in both legs', 'Numbness around your genitals or bottom', 'Trouble peeing, or losing control of your bladder or bowels', 'It started after a serious accident, such as a car crash']],
      'See a doctor soon if you feel feverish or unwell, if the pain is severe or getting worse quickly, or if it hasn’t improved after a few weeks.',
      ['h', 'Before your first class'],
      'Tell your instructor about your back. If you have a spine condition, or you’re pregnant, ask your doctor which movements to avoid.'],
    src: [['NCCIH: Yoga, effectiveness and safety', 'https://www.nccih.nih.gov/health/yoga-effectiveness-and-safety'], ['NCCIH: Yoga for pain, what the science says', 'https://www.nccih.nih.gov/health/providers/digest/yoga-for-pain-science'], ['NHS: Back pain', 'https://www.nhs.uk/conditions/back-pain/']] },
  { id: 'pigeon', cat: 'Poses', title: 'Pigeon pose, and how to work up to it', img: 'pigeon', mins: 4, by: 'anil', dek: 'A strong stretch for the hips. Start with the version on your back, and take your time.',
    body: ['The picture above shows a deep version of pigeon pose, with the back foot drawn in and held by the hands. It takes years for most people, and many never need to go that far. The basic pose gives your hips a good stretch on its own.',
      'In Sanskrit the full pose is called Eka Pada Rajakapotasana, or one-legged king pigeon. The one taught in most classes is a simpler variation of it.',
      ['h', 'Who should skip it'],
      '<a href="https://www.yogajournal.com/poses/pigeon-pose/" target="_blank" rel="noopener">Yoga Journal</a> advises avoiding pigeon if you have knee or sacroiliac discomfort (the sacroiliac joints are at the back of your pelvis). Leave it out after a recent knee or hip operation too, unless your doctor or physical therapist says it’s fine.',
      ['h', 'Start with figure four'],
      'This gives you a similar stretch without putting weight on your knee.',
      ['l', ['Lie on your back with both knees bent and your feet on the floor.', 'Cross your right ankle over your left thigh, just above the knee.', 'Stay there, or hold the back of your left thigh and draw it toward you.', 'Take five to ten slow breaths and change sides.']],
      'If this already feels like plenty, stay with it for a few weeks.',
      ['h', 'Moving into pigeon'],
      ['l', ['Start on your hands and knees.', 'Slide your right knee forward, toward your right hand. Bring your right foot across toward the left side, as far as is comfortable.', 'Stretch your left leg straight back behind you.', 'Put a folded blanket under your right hip so that you’re not tipping to one side.', 'Stay upright with your hands on the floor, or fold forward over your front leg.', 'Breathe for five to ten breaths, then come out slowly and change sides.']],
      ['h', 'What you should feel'],
      'You want a stretch in the outer hip and buttock of your front leg, and maybe the front of the other hip. You should never feel pain in your knee. If you do, bring your front foot closer to your body, add more height under your hip, or go back to figure four.',
      ['h', 'Going further'],
      'The next step is to bend your back knee and hold that foot with one hand. Work on this with an instructor, after a proper warm-up, and only once the basic pose feels easy.'],
    src: [['Yoga Journal: Pigeon Pose', 'https://www.yogajournal.com/poses/pigeon-pose/'], ['Peloton: How to do pigeon pose', 'https://www.onepeloton.com/en-CA/blog/pigeon-pose']] }
];

const FAQ = [
  ['What happens in the free session?', 'You join one live online yoga session and practice with your instructor. It’s free, and you don’t have to continue afterwards.'],
  ['How do I book it?', 'Share your phone number on this page. We’ll connect with you, confirm your place and agree a time.'],
  ['I’ve never done yoga. Is that a problem?', 'Not at all. Every pose is shown with an easier version, and you can rest whenever you like. Tell us you’re new and we’ll take it slowly.'],
  ['Is yoga for men too?', 'Yes. Our classes are for everyone, and we have a male and a female instructor. You don’t need to be flexible to start.'],
  ['Is yoga safe?', 'For healthy people, yoga is generally considered safe when it’s done properly with a qualified instructor. Sprains and strains are the most common injuries, and serious ones are rare. If you’re pregnant, older or have a health condition, speak to your doctor first and tell your instructor, because some poses may need changing. Source: ' + NCCIH + '.'],
  ['Will it help with stress or back pain?', 'It may. Studies have found that yoga can lower how stressed people feel, and it may ease low back pain a little. It works alongside medical care and shouldn’t replace it. Source: ' + NCCIH + '.'],
  ['What do I need?', 'A yoga mat or a rug that doesn’t slip, comfortable clothes, and a phone or laptop with a camera and internet. A cushion helps too.'],
  ['How do I find out about membership?', 'Share your number and we’ll go through the options with you. There’s no pressure to decide during your free session.']
];

const GUIDES = [
  { id: 'back-pain', name: 'Back pain', title: 'Yoga for back pain', pic: 'cat', intro: 'Gentle, regular movement is a sensible place to start with an ordinary stiff back. Research suggests yoga may help a little, about as much as other exercise does.', a: ['Good to try', ['Cat and cow', 'Child’s pose', 'A low bridge', 'Knees to chest']], b: ['Leave out for now', ['Deep forward folds with straight legs', 'Fast or forceful twists', 'Anything that makes the pain worse']], more: 'article-back', moreT: 'Read the full guide', prog: ['everyday', 'release', 'digest'] },
  { id: 'knee-pain', name: 'Knee pain', title: 'Yoga with sore knees', pic: 'cleg', intro: 'You can do a lot of yoga sitting or lying down. When you do stand or kneel, use padding and keep the bends small.', a: ['Good to try', ['Straightening each leg while seated', 'Standing up slowly from a chair', 'A folded blanket under your knees', 'Figure four on your back']], b: ['Leave out for now', ['Deep squats and lunges', 'Sitting back on your heels', 'Pigeon pose and lotus']], prog: ['strength', 'release', 'everyday'] },
  { id: 'pcos', name: 'PCOS', title: 'Yoga with PCOS', pic: 'warrior', intro: 'Regular exercise is usually recommended as part of managing PCOS, along with medical care. Yoga is one way to get it. It won’t cure PCOS, and it shouldn’t replace your treatment.', a: ['Good to try', ['A routine you can keep up most weeks', 'Some strength work', 'Slow breathing on stressful days']], b: ['Be careful with', ['Anyone who promises a cure', 'Stopping medication without asking your doctor']], prog: ['strength', 'everyday', 'mudra'] },
  { id: 'sleep', name: 'Better sleep', title: 'Yoga for better sleep', pic: 'legs', intro: 'Several studies have found that yoga helps some people sleep better, including older adults and women with sleep problems. A short, slow practice before bed is an easy way to try it.', a: ['Good to try', ['Legs up the wall', 'Slow breathing', 'The same time every evening', 'Dim lights']], b: ['Leave out', ['Hard exercise right before bed', 'Looking at your phone between poses']], more: 'practice-sleep', moreT: 'Try the bedtime practice', prog: ['digest', 'mudra', 'release'] }
];

// Pose drawings: [line paths, head x, head y]
const POSES = {
  stand: ['M60 96V46M40 78V64Q40 46 60 46Q80 46 80 64V78', 60, 26], reach: ['M60 96V52M38 10V32Q38 52 60 52Q82 52 82 32V10', 60, 28],
  fold: ['M78 96V42Q78 20 58 20Q38 20 38 42V88', 58, 56], half: ['M82 96V56Q82 40 66 40H36M50 40V72', 20, 40],
  warrior: ['M14 42H106M60 42V68M106 96 74 74Q66 68 56 68H42Q30 68 30 80V96', 60, 21], cat: ['M34 96V66Q34 38 61 38Q88 38 88 66V78Q88 90 100 90H116', 15, 62],
  lunge: ['M66 10V60Q66 90 92 90H114M34 96V74Q34 62 46 62H66', 48, 34], side: ['M20 90H100M66 90Q70 40 20 28', 36, 58],
  child: ['M78 90H110Q110 54 82 54Q62 54 52 74Q44 90 28 90H8', 62, 92], plank: ['M30 48 112 90M42 54V96', 14, 40],
  chair: ['M56 96 46 78Q42 70 52 70H72Q84 70 79 59L56 10', 48, 42], splank: ['M34 52 112 92M34 96V10', 16, 44],
  lie: ['M28 90H96Q106 90 106 80V72', 12, 89], sit: ['M18 91H102M60 91V48M32 80Q34 48 60 48Q86 48 88 80', 60, 27],
  sfold: ['M12 90H88Q102 90 102 78Q102 48 74 48Q48 48 32 72', 58, 72], ltwist: ['M30 50H70Q86 50 86 64Q86 82 100 82H114M42 14V86', 15, 50],
  legs: ['M30 90H66Q80 90 80 76V10', 13, 88], cseat: ['M46 40V54Q46 68 60 68H66Q80 68 80 82V96', 46, 20, 1],
  creach: ['M46 8V54Q46 68 60 68H66Q80 68 80 82V96', 64, 30, 1], cleg: ['M46 40V54Q46 68 60 68H112', 46, 20, 1]
};
// full width of each large photo, used to offer the sharp version to big screens
const WIDE = {room: 3072, everyday: 3840, plank: 3072, hands: 3072, face: 2048, river: 3072, mudra: 3840, porch: 3840, warriors: 3840, eagle: 2592, handstand: 1536, fieldman: 3840, summit: 3840, group: 3840, mats: 3133, garden: 3840, leaf: 3072, columns: 3830, downdog: 3600, child: 2048, pigeon: 2048};
