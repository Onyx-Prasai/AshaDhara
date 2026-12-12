/**
 * db/seed.ts
 *
 * Idempotent synthetic demo data seeder for AashaDhara.
 * Run via: pnpm seed  (or: npm run seed)
 *
 * All data is clearly fake:
 *   - School: "Demo Community School"
 *   - Pseudonyms only for students (no real names or diagnoses)
 *   - Hashed demo passwords using Node crypto.scryptSync
 */

import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import mysql, { type ResultSetHeader } from "mysql2/promise";

// Load .env.local if present
function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

interface LessonSeed {
  title: string;
  subject: string;
  grade: string;
  original_text: string;
  easy_read: {
    summary: string;
    key_words: { word: string; simple_meaning: string }[];
    easy_read: string[];
  };
  listen: {
    listen_script: string;
  };
  visual: {
    visual_steps: {
      step_number: number;
      title: string;
      description: string;
      icon_hint: string;
      alt_text: string;
    }[];
  };
  quiz: {
    quiz: {
      question: string;
      options: string[];
      correct_index: number;
      hint: string;
      kind_feedback_correct: string;
      kind_feedback_retry: string;
    }[];
  };
  teacher_plan: {
    objectives: string[];
    activity: string;
    discussion_questions: string[];
    assessment_tip: string;
  };
}

const LESSONS: LessonSeed[] = [
  {
    title: "The Water Cycle",
    subject: "Science",
    grade: "Grade 5",
    original_text:
      "The water cycle shows how water moves around Earth. First, the sun warms water in rivers, lakes, and oceans. The warm water turns into invisible water vapour and rises into the sky. This is called evaporation. High in the sky, the air is cool. The water vapour cools down and turns back into tiny water droplets to form clouds. This is called condensation. When the clouds get heavy with water droplets, rain or snow falls back to Earth. This is called precipitation. The water flows back into rivers and oceans, and the cycle starts again.",
    easy_read: {
      summary:
        "Water moves in a circle from Earth to the sky and back again. The sun drives this cycle.",
      key_words: [
        { word: "Evaporation", simple_meaning: "Warm water turns into gas and rises up." },
        { word: "Condensation", simple_meaning: "Cool gas turns into tiny drops to make clouds." },
        { word: "Precipitation", simple_meaning: "Rain or snow falls from clouds to Earth." },
      ],
      easy_read: [
        "Water moves in a circle around Earth.",
        "The sun warms water in rivers and oceans.",
        "Warm water turns into invisible water vapour.",
        "The water vapour rises up into the sky.",
        "This rising step is called evaporation.",
        "High in the sky, the air is cool.",
        "Cool vapour turns into tiny water droplets.",
        "Many droplets join together to make clouds.",
        "Heavy clouds drop rain or snow to Earth.",
        "Water flows back to rivers and starts again.",
      ],
    },
    listen: {
      listen_script:
        "Let us learn about the water cycle. Water on Earth is always moving. First, the sun shines on rivers and oceans and warms the water. The warm water rises into the air as vapour. Next, high up in the cool sky, the vapour turns into tiny drops and forms clouds. Finally, when the clouds grow heavy, rain or snow falls back down. Recap: Sun warms water, clouds form, and rain falls back to Earth.",
    },
    visual: {
      visual_steps: [
        {
          step_number: 1,
          title: "Sun warms water",
          description: "The sun heats rivers, lakes, and oceans so water rises as vapour.",
          icon_hint: "sun",
          alt_text: "A bright sun shining down over blue ocean waves with arrows pointing upward.",
        },
        {
          step_number: 2,
          title: "Clouds form",
          description: "Water vapour cools high in the sky and forms soft clouds.",
          icon_hint: "cloud",
          alt_text: "Cool air turning rising vapour into a fluffy white cloud in the sky.",
        },
        {
          step_number: 3,
          title: "Rain falls down",
          description: "Heavy clouds release rain or snow back onto land and rivers.",
          icon_hint: "rain",
          alt_text: "Raindrops falling from a grey cloud onto green hills and a river.",
        },
      ],
    },
    quiz: {
      quiz: [
        {
          question: "What warms the water in rivers and oceans?",
          options: ["The sun", "The moon"],
          correct_index: 0,
          hint: "Look at Step 1: what shines brightly in the daytime sky?",
          kind_feedback_correct: "Great job! The sun warms the water so it can rise.",
          kind_feedback_retry: "Good try! Check the hint and think about what gives heat.",
        },
        {
          question: "What forms when water vapour cools high in the sky?",
          options: ["Rocks", "Clouds", "Sand"],
          correct_index: 1,
          hint: "You can see these floating in the sky.",
          kind_feedback_correct: "Yes! Cool water droplets join together to form clouds.",
          kind_feedback_retry: "Almost! Think about what floats in the sky before it rains.",
        },
        {
          question: "What do we call rain or snow falling from heavy clouds?",
          options: ["Evaporation", "Precipitation"],
          correct_index: 1,
          hint: "Evaporation goes up; this word means water falls down.",
          kind_feedback_correct: "Well done! Precipitation means rain or snow falling to Earth.",
          kind_feedback_retry: "Take another look at the key words — you are very close!",
        },
        {
          question: "Where does the fallen rainwater flow back to?",
          options: ["Rivers and oceans", "Outer space"],
          correct_index: 0,
          hint: "It returns to where the cycle started on Earth.",
          kind_feedback_correct: "Spot on! The water returns to rivers and oceans to start again.",
          kind_feedback_retry: "Think about where water collects on the ground.",
        },
      ],
    },
    teacher_plan: {
      objectives: [
        "Name the three main stages: evaporation, condensation, and precipitation.",
        "Trace how water moves in a continuous circle.",
      ],
      activity:
        "Place a clear bowl of warm water near a sunny window with plastic wrap on top to watch tiny droplets form.",
      discussion_questions: [
        "Where have you seen water turn into clouds or steam at home?",
        "Why do puddles disappear after a sunny morning?",
      ],
      assessment_tip:
        "Ask students to point to or describe one step of the cycle using the visual cards.",
    },
  },
  {
    title: "Parts of a Plant",
    subject: "Science",
    grade: "Grade 4",
    original_text:
      "A plant has four main parts that help it live and grow. Roots grow underground and hold the plant steady in the soil. Roots also drink water and nutrients from the soil. The stem stands tall and carries water from the roots up to the leaves. Leaves use sunlight, air, and water to make food for the plant. Flowers are often bright and colourful, and they make seeds so new plants can grow.",
    easy_read: {
      summary:
        "A plant has roots, a stem, leaves, and flowers. Each part has a helpful job.",
      key_words: [
        { word: "Roots", simple_meaning: "Parts underground that drink water." },
        { word: "Stem", simple_meaning: "The tall stalk that carries water up." },
        { word: "Leaves", simple_meaning: "Green parts that make food using sunlight." },
      ],
      easy_read: [
        "A plant has four main parts.",
        "Roots grow under the soil.",
        "Roots hold the plant steady.",
        "Roots drink water from the soil.",
        "The stem carries water up the plant.",
        "Leaves catch sunlight and fresh air.",
        "Leaves make food for the plant.",
        "Flowers are bright and make seeds.",
        "Seeds grow into new plants.",
      ],
    },
    listen: {
      listen_script:
        "Today we are exploring the parts of a plant. First, roots hide in the soil and drink water. Next, the stem acts like a straw and carries water upward. Then, green leaves use sunlight to make food. Finally, flowers make seeds for new plants. Recap: Roots drink, stems carry, leaves make food, and flowers make seeds.",
    },
    visual: {
      visual_steps: [
        {
          step_number: 1,
          title: "Roots drink water",
          description: "Roots spread in the soil to hold the plant and absorb water.",
          icon_hint: "water",
          alt_text: "Plant roots reaching down into brown soil surrounded by blue water drops.",
        },
        {
          step_number: 2,
          title: "Leaves make food",
          description: "Green leaves catch warm sunlight to make food for the plant.",
          icon_hint: "leaf",
          alt_text: "A green leaf receiving rays of sunlight.",
        },
        {
          step_number: 3,
          title: "Flowers make seeds",
          description: "Bright flowers produce seeds that can grow into new plants.",
          icon_hint: "plant",
          alt_text: "A blooming flower with small seeds inside.",
        },
      ],
    },
    quiz: {
      quiz: [
        {
          question: "Which part of the plant grows underground?",
          options: ["Roots", "Flowers"],
          correct_index: 0,
          hint: "This part holds the plant steady in the soil.",
          kind_feedback_correct: "Yes! Roots grow underground and drink water.",
          kind_feedback_retry: "Try again! Think about what is hidden in the soil.",
        },
        {
          question: "Which part carries water up from the roots?",
          options: ["The stem", "The seeds"],
          correct_index: 0,
          hint: "It stands tall between the roots and the leaves.",
          kind_feedback_correct: "Great! The stem carries water to the leaves.",
          kind_feedback_retry: "Check the middle part of the plant and try again.",
        },
        {
          question: "What do leaves use sunlight to make?",
          options: ["Soil", "Food"],
          correct_index: 1,
          hint: "Leaves help feed the whole plant.",
          kind_feedback_correct: "Wonderful! Leaves make food using sunlight, air, and water.",
          kind_feedback_retry: "Look at the hint — why does a plant need green leaves?",
        },
        {
          question: "What do flowers make so new plants can grow?",
          options: ["Seeds", "Stones"],
          correct_index: 0,
          hint: "You plant these in soil to grow a baby plant.",
          kind_feedback_correct: "Right! Flowers make seeds for new plants.",
          kind_feedback_retry: "Think about what you plant in a garden pot.",
        },
      ],
    },
    teacher_plan: {
      objectives: [
        "Identify roots, stem, leaves, and flowers on a real or drawn plant.",
        "Match each plant part to its job.",
      ],
      activity:
        "Bring a small potted herb or drawing and let students touch or point to each part as you name its job.",
      discussion_questions: [
        "Which part of a plant do we eat when we eat carrots or spinach?",
        "What happens if a plant gets no sunlight?",
      ],
      assessment_tip: "Let students match 4 picture cards to the 4 jobs without time pressure.",
    },
  },
  {
    title: "Our Community Helpers",
    subject: "Social Studies",
    grade: "Grade 4",
    original_text:
      "A community is a place where people live, work, and help one another. Many community helpers keep our neighbourhood safe, clean, and healthy. Teachers help children learn new skills at school. Doctors and nurses care for people when they feel unwell. Farmers grow fresh vegetables, rice, and fruit for everyone to eat. Sanitation workers keep our streets clean. Everyone in a community is important.",
    easy_read: {
      summary:
        "Community helpers work together to keep our neighbourhood safe, healthy, and fed.",
      key_words: [
        { word: "Community", simple_meaning: "People living and helping in one place." },
        { word: "Farmer", simple_meaning: "A person who grows food for everyone." },
        { word: "Nurse", simple_meaning: "A helper who cares for sick people." },
      ],
      easy_read: [
        "A community is where people live together.",
        "Community helpers support everyone every day.",
        "Teachers help children learn at school.",
        "Doctors and nurses care for sick people.",
        "Farmers grow rice, fruit, and vegetables.",
        "Sanitation workers keep our streets clean.",
        "Every helper makes our town better.",
      ],
    },
    listen: {
      listen_script:
        "Let us talk about our community helpers. A community works best when people help one another. Teachers guide us at school. Doctors and nurses help us stay healthy. Farmers grow our food, and sanitation workers keep our streets clean. Recap: Many helpers work together so our community stays safe, healthy, and kind.",
    },
    visual: {
      visual_steps: [
        {
          step_number: 1,
          title: "Teachers guide learning",
          description: "Teachers help students read, count, and explore new ideas.",
          icon_hint: "book",
          alt_text: "An open book representing teachers helping students learn in school.",
        },
        {
          step_number: 2,
          title: "Farmers grow food",
          description: "Farmers grow fresh crops, fruit, and vegetables for families.",
          icon_hint: "plant",
          alt_text: "Green crops growing in a farm field.",
        },
        {
          step_number: 3,
          title: "Neighbours care together",
          description: "Doctors, nurses, and workers keep everyone safe and healthy.",
          icon_hint: "earth",
          alt_text: "A globe symbolising people caring for their shared community.",
        },
      ],
    },
    quiz: {
      quiz: [
        {
          question: "Who helps children learn new skills at school?",
          options: ["Teachers", "Pilots"],
          correct_index: 0,
          hint: "They work in classrooms with students.",
          kind_feedback_correct: "Yes! Teachers help students learn at school.",
          kind_feedback_retry: "Try again! Who do you see in a classroom?",
        },
        {
          question: "Who grows fresh vegetables, rice, and fruit?",
          options: ["Farmers", "Bakers"],
          correct_index: 0,
          hint: "They work on fields and farms.",
          kind_feedback_correct: "Great job! Farmers grow food for the community.",
          kind_feedback_retry: "Think about who plants crops in the soil.",
        },
        {
          question: "Who cares for people when they feel unwell?",
          options: ["Doctors and nurses", "Drivers"],
          correct_index: 0,
          hint: "You visit them at a clinic or hospital.",
          kind_feedback_correct: "Correct! Doctors and nurses help people feel better.",
          kind_feedback_retry: "Check the hint — who works at a health clinic?",
        },
        {
          question: "Who keeps our streets clean?",
          options: ["Sanitation workers", "Singers"],
          correct_index: 0,
          hint: "They collect waste and sweep roads.",
          kind_feedback_correct: "Well done! Sanitation workers keep our streets clean.",
          kind_feedback_retry: "Give it another try — think about keeping roads tidy.",
        },
      ],
    },
    teacher_plan: {
      objectives: [
        "Name three community helpers and how they help.",
        "Show appreciation for everyday helpers in the neighbourhood.",
      ],
      activity: "Create thank-you cards in class for a local school or community helper.",
      discussion_questions: [
        "How can we help keep our classroom clean too?",
        "Which helper did you see on your way to school today?",
      ],
      assessment_tip: "Let students draw or name one helper and explain how they help.",
    },
  },
  {
    title: "The Five Senses",
    subject: "Science",
    grade: "Grade 5",
    original_text:
      "Humans have five senses that help us understand the world around us. We use our eyes to see colours, shapes, and light. We use our ears to hear music, voices, and sounds. We use our nose to smell flowers and food. We use our tongue to taste sweet, sour, salty, and bitter flavours. We use our skin to touch and feel if something is hot, cold, soft, or rough.",
    easy_read: {
      summary:
        "Our five senses are sight, hearing, smell, taste, and touch. They help us explore.",
      key_words: [
        { word: "Sight", simple_meaning: "Using eyes to see light and shapes." },
        { word: "Hearing", simple_meaning: "Using ears to listen to sounds." },
        { word: "Touch", simple_meaning: "Using skin to feel warm, cold, or soft." },
      ],
      easy_read: [
        "We have five helpful senses.",
        "We use our eyes to see.",
        "We use our ears to hear sounds.",
        "We use our nose to smell.",
        "We use our tongue to taste food.",
        "We use our skin to feel touch.",
        "All five senses keep us safe.",
      ],
    },
    listen: {
      listen_script:
        "Let us explore our five senses. Our eyes help us see shapes and colours. Our ears help us hear voices and music. Our nose smells fresh flowers. Our tongue tastes sweet or sour food. Our skin feels warm sun or a soft blanket. Recap: Sight, hearing, smell, taste, and touch help us notice the world.",
    },
    visual: {
      visual_steps: [
        {
          step_number: 1,
          title: "Eyes see light",
          description: "Eyes help us notice colours, shapes, and words.",
          icon_hint: "sun",
          alt_text: "Bright sunlight showing colours and shapes.",
        },
        {
          step_number: 2,
          title: "Nose and tongue",
          description: "Our nose smells flowers and our tongue tastes food.",
          icon_hint: "leaf",
          alt_text: "A fresh green leaf representing nature scents and tastes.",
        },
        {
          step_number: 3,
          title: "Skin feels touch",
          description: "Skin tells us if water is warm or cool.",
          icon_hint: "water",
          alt_text: "A water droplet showing cool touch on skin.",
        },
      ],
    },
    quiz: {
      quiz: [
        {
          question: "Which body part do we use to hear music?",
          options: ["Ears", "Nose"],
          correct_index: 0,
          hint: "They are on the sides of your head.",
          kind_feedback_correct: "Yes! Our ears help us hear sounds and music.",
          kind_feedback_retry: "Try again! Think about what listens to sound.",
        },
        {
          question: "What do we use our nose for?",
          options: ["To smell", "To see"],
          correct_index: 0,
          hint: "Think about smelling a flower or warm bread.",
          kind_feedback_correct: "Great! We use our nose to smell.",
          kind_feedback_retry: "Check the hint and try once more!",
        },
        {
          question: "Which part tastes sweet and sour flavours?",
          options: ["Tongue", "Eyes"],
          correct_index: 0,
          hint: "It is inside your mouth.",
          kind_feedback_correct: "Correct! Our tongue tastes flavours.",
          kind_feedback_retry: "Almost! Think about what touches food in your mouth.",
        },
        {
          question: "How do we feel if something is soft or rough?",
          options: ["Touch with skin", "Listen with ears"],
          correct_index: 0,
          hint: "Your hands and fingers are covered in this.",
          kind_feedback_correct: "Awesome! Skin lets us feel touch.",
          kind_feedback_retry: "Think about touching a soft blanket with your hand.",
        },
      ],
    },
    teacher_plan: {
      objectives: [
        "Match each of the five senses to its body part.",
        "Give one everyday example for each sense.",
      ],
      activity:
        "Pass around a Mystery Bag with safe textured objects (a smooth stone, a soft cloth) for students to feel without looking.",
      discussion_questions: [
        "Which sense helps you enjoy your favourite meal?",
        "How do people use other senses if one sense works differently?",
      ],
      assessment_tip: "Accept verbal, pointed, or written matches for the 5 senses.",
    },
  },
  {
    title: "Simple Machines",
    subject: "Science",
    grade: "Grade 6",
    original_text:
      "Simple machines make work easier by helping us push, pull, or lift heavy things with less effort. A lever is a stiff bar that rests on a turning point, like a seesaw. A ramp, or inclined plane, lets us roll a heavy box up instead of lifting it straight up. A wheel and axle helps carts and bicycles move smoothly across the ground. A pulley uses a wheel and a rope to lift buckets or flags.",
    easy_read: {
      summary:
        "Simple machines help us move or lift heavy things more easily.",
      key_words: [
        { word: "Lever", simple_meaning: "A stiff bar that tips on a point, like a seesaw." },
        { word: "Ramp", simple_meaning: "A sloped path used to roll heavy things up." },
        { word: "Pulley", simple_meaning: "A wheel and rope used to lift things up." },
      ],
      easy_read: [
        "Simple machines make work easier.",
        "They help us lift or move heavy things.",
        "A lever is like a seesaw.",
        "A ramp is a sloped path.",
        "It is easier to roll up a ramp.",
        "Wheels help carts and bikes roll.",
        "A pulley uses a wheel and a rope.",
        "Pulleys help lift heavy buckets.",
      ],
    },
    listen: {
      listen_script:
        "Let us learn about simple machines. People use simple machines every day to save effort. A seesaw is a lever. A sloped path at a doorway is a ramp. Bicycles use wheels and axles to roll smoothly. Flagpoles use a pulley with a rope. Recap: Levers, ramps, wheels, and pulleys make heavy jobs easier.",
    },
    visual: {
      visual_steps: [
        {
          step_number: 1,
          title: "Lever tips up",
          description: "A lever rests on a turning point to lift heavy loads.",
          icon_hint: "earth",
          alt_text: "A balanced seesaw bar resting on a centre point.",
        },
        {
          step_number: 2,
          title: "Ramp slopes gently",
          description: "A ramp lets wheelchairs and carts roll up smoothly.",
          icon_hint: "book",
          alt_text: "A smooth sloped ramp leading up to a doorway.",
        },
        {
          step_number: 3,
          title: "Pulley lifts loads",
          description: "Pulling down on a rope lifts a bucket or flag upward.",
          icon_hint: "water",
          alt_text: "A rope over a small wheel lifting a water bucket.",
        },
      ],
    },
    quiz: {
      quiz: [
        {
          question: "Which playground toy is an example of a lever?",
          options: ["A seesaw", "A slide"],
          correct_index: 0,
          hint: "It has a stiff bar resting on a middle turning point.",
          kind_feedback_correct: "Yes! A seesaw is a classic lever.",
          kind_feedback_retry: "Try again! Think about which toy tips up and down on a middle point.",
        },
        {
          question: "What does a ramp help us do?",
          options: ["Roll heavy things up", "Freeze water"],
          correct_index: 0,
          hint: "A ramp is a sloped path.",
          kind_feedback_correct: "Spot on! Ramps let us roll things instead of lifting.",
          kind_feedback_retry: "Think about wheelchair ramps at school.",
        },
        {
          question: "What two parts does a pulley use?",
          options: ["A wheel and a rope", "A leaf and soil"],
          correct_index: 0,
          hint: "You pull the rope to raise a flag.",
          kind_feedback_correct: "Great! A pulley uses a wheel and a rope.",
          kind_feedback_retry: "Check Step 3 and try again!",
        },
        {
          question: "Why do we use simple machines?",
          options: ["To make work easier", "To make boxes heavier"],
          correct_index: 0,
          hint: "They help us use less effort.",
          kind_feedback_correct: "Well done! Simple machines make work easier.",
          kind_feedback_retry: "Look at the first sentence of the lesson.",
        },
      ],
    },
    teacher_plan: {
      objectives: [
        "Recognize levers, ramps, wheels, and pulleys in everyday school objects.",
        "Explain why a ramp reduces lifting effort.",
      ],
      activity:
        "Use a ruler and a pencil as a mini lever to lift a heavy eraser, noticing how moving the pencil changes effort.",
      discussion_questions: [
        "Where do we see ramps in our school building?",
        "How does a doorknob act like a wheel and axle?",
      ],
      assessment_tip: "Ask students to spot one simple machine in the classroom.",
    },
  },
  {
    title: "Healthy Food Choices",
    subject: "English",
    grade: "Grade 6",
    original_text:
      "Eating a balanced mix of foods gives our body energy to play, think, and grow. Grains like rice, roti, and oats give us steady energy for the day. Fruits and vegetables are full of vitamins that protect us from illness. Beans, lentils, milk, and eggs help build strong muscles. Drinking clean water every day keeps our body fresh and active.",
    easy_read: {
      summary:
        "Balanced meals with grains, fruits, vegetables, protein, and water keep us strong.",
      key_words: [
        { word: "Energy", simple_meaning: "Power to run, think, and play." },
        { word: "Vitamins", simple_meaning: "Helpful nutrients in fruit and vegetables." },
        { word: "Balanced", simple_meaning: "Having a healthy mix of different foods." },
      ],
      easy_read: [
        "Healthy food gives our body energy.",
        "Rice and roti give steady energy.",
        "Fruits and vegetables have helpful vitamins.",
        "Vitamins help protect us from illness.",
        "Lentils, milk, and eggs build muscles.",
        "Clean water keeps our body fresh.",
        "A mix of foods helps us grow.",
      ],
    },
    listen: {
      listen_script:
        "Let us read about healthy food choices. Different foods help our body in different ways. Grains like rice and oats give us energy to learn and play. Bright fruits and vegetables give us vitamins. Lentils, milk, and eggs help our muscles grow. And clean water keeps us fresh all day. Recap: Eat a colourful mix of foods and drink clean water.",
    },
    visual: {
      visual_steps: [
        {
          step_number: 1,
          title: "Grains give energy",
          description: "Rice, oats, and roti fuel our brain and body for school.",
          icon_hint: "sun",
          alt_text: "A warm sun symbolising steady daily energy from grains.",
        },
        {
          step_number: 2,
          title: "Fruits protect health",
          description: "Fruits and vegetables provide vitamins to keep us well.",
          icon_hint: "plant",
          alt_text: "Fresh green leaves and fruit representing vitamins.",
        },
        {
          step_number: 3,
          title: "Drink clean water",
          description: "Clean water keeps our body active and refreshed.",
          icon_hint: "water",
          alt_text: "A clear blue water drop representing drinking water.",
        },
      ],
    },
    quiz: {
      quiz: [
        {
          question: "Which foods give us steady energy for the day?",
          options: ["Rice and roti", "Candy"],
          correct_index: 0,
          hint: "They are grains we eat at meals.",
          kind_feedback_correct: "Yes! Grains like rice and roti give steady energy.",
          kind_feedback_retry: "Try again! Look for the grains in the text.",
        },
        {
          question: "What do fruits and vegetables give us to protect from illness?",
          options: ["Vitamins", "Salt"],
          correct_index: 0,
          hint: "Check the key words list!",
          kind_feedback_correct: "Great job! Vitamins in fruits and vegetables protect our health.",
          kind_feedback_retry: "Take a peek at the key words and try again.",
        },
        {
          question: "Which foods help build strong muscles?",
          options: ["Lentils, milk, and eggs", "Soda"],
          correct_index: 0,
          hint: "These protein foods help your body grow strong.",
          kind_feedback_correct: "Correct! Lentils, milk, and eggs build muscles.",
          kind_feedback_retry: "Almost! Check which foods build muscles.",
        },
        {
          question: "What should we drink every day to stay fresh and active?",
          options: ["Clean water", "Paint"],
          correct_index: 0,
          hint: "It is clear and essential for life.",
          kind_feedback_correct: "Spot on! Clean water keeps us fresh.",
          kind_feedback_retry: "Think about what every living thing drinks.",
        },
      ],
    },
    teacher_plan: {
      objectives: [
        "Sort everyday foods into energy, vitamin, and muscle-building groups.",
        "Write or draw one balanced meal plate.",
      ],
      activity:
        "Draw a circle plate on paper divided into 3 parts and let students sketch or write one food in each part.",
      discussion_questions: [
        "What is your favourite fruit or vegetable?",
        "Why is drinking clean water important during playtime?",
      ],
      assessment_tip: "Invite students to share one healthy food they enjoy at home.",
    },
  },
];

async function runSeed() {
  loadEnvLocal();

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST ?? "127.0.0.1",
    user: process.env.DB_USER ?? "root",
    password: process.env.DB_PASSWORD ?? "",
    database: process.env.DB_NAME ?? "aashadhara",
    port: 3306,
  });

  try {
    // Ensure schema supports 'student' role and is_active flag
    await conn.execute(
      `ALTER TABLE users
       MODIFY COLUMN role ENUM('student','teacher','admin') NOT NULL DEFAULT 'teacher'`
    );
    await conn
      .execute(
        `ALTER TABLE users ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1`
      )
      .catch(() => {
        /* column already exists */
      });

    await conn.beginTransaction();

    // 1. Wipe existing demo data safely in dependency order
    await conn.execute(`DELETE FROM progress`);
    await conn.execute(`DELETE FROM ieps`);
    await conn.execute(`DELETE FROM materials`);
    await conn.execute(`DELETE FROM lessons`);
    await conn.execute(`DELETE FROM students`);
    await conn.execute(`DELETE FROM classes`);
    await conn.execute(`DELETE FROM users`);

    // Reset auto-increment counters for clean IDs (1..N)
    for (const tbl of [
      "progress",
      "ieps",
      "materials",
      "lessons",
      "students",
      "classes",
      "users",
    ]) {
      await conn.execute(`ALTER TABLE ${tbl} AUTO_INCREMENT = 1`);
    }

    // 2. Insert Users (1 admin, 2 teachers, 8 student accounts — all hashed)
    const adminHash = hashPassword("demo-admin");
    const teacherHash = hashPassword("demo-teacher");
    const studentHash = hashPassword("demo-student");

    const userSpecs = [
      { name: "Demo Admin", email: "admin@demo-school.local", role: "admin", hash: adminHash },
      { name: "Demo Teacher 1", email: "teacher1@demo-school.local", role: "teacher", hash: teacherHash },
      { name: "Demo Teacher 2", email: "teacher2@demo-school.local", role: "teacher", hash: teacherHash },
      { name: "Aarav (Demo Student)", email: "aarav@demo-school.local", role: "student", hash: studentHash },
      { name: "Sita (Demo Student)", email: "sita@demo-school.local", role: "student", hash: studentHash },
      { name: "Ramesh (Demo Student)", email: "ramesh@demo-school.local", role: "student", hash: studentHash },
      { name: "Anisha (Demo Student)", email: "anisha@demo-school.local", role: "student", hash: studentHash },
      { name: "Bikash (Demo Student)", email: "bikash@demo-school.local", role: "student", hash: studentHash },
      { name: "Maya (Demo Student)", email: "maya@demo-school.local", role: "student", hash: studentHash },
      { name: "Kiran (Demo Student)", email: "kiran@demo-school.local", role: "student", hash: studentHash },
      { name: "Puja (Demo Student)", email: "puja@demo-school.local", role: "student", hash: studentHash },
    ];

    const userIds: number[] = [];
    for (const u of userSpecs) {
      const [res] = await conn.execute<ResultSetHeader>(
        `INSERT INTO users (name, email, role, password_hash, is_demo)
         VALUES (?, ?, ?, ?, 1)`,
        [u.name, u.email, u.role, u.hash]
      );
      userIds.push(res.insertId);
    }
    const teacher1Id = userIds[1];
    const teacher2Id = userIds[2];

    // 3. Insert School & Classes (Demo Community School, Grades 4, 5, 6)
    const classSpecs = [
      { teacherId: teacher1Id, name: "Demo Community School — Grade 4" },
      { teacherId: teacher1Id, name: "Demo Community School — Grade 5" },
      { teacherId: teacher2Id, name: "Demo Community School — Grade 6" },
    ];
    const classIds: Record<string, number> = {};
    for (const c of classSpecs) {
      const [res] = await conn.execute<ResultSetHeader>(
        `INSERT INTO classes (teacher_id, name) VALUES (?, ?)`,
        [c.teacherId, c.name]
      );
      if (c.name.includes("Grade 4")) classIds["Grade 4"] = res.insertId;
      if (c.name.includes("Grade 5")) classIds["Grade 5"] = res.insertId;
      if (c.name.includes("Grade 6")) classIds["Grade 6"] = res.insertId;
    }

    // 4. Insert 8 Students (pseudonyms only)
    const studentSpecs = [
      {
        pseudonym: "Aarav",
        grade: "Grade 5",
        needs: ["very_short_sentences", "pictures_steps", "extra_time_no_timers"],
        preferred_mode: "read",
        strengths: "Curious about nature and loves drawing diagrams.",
        current_challenge: "Long paragraphs feel tiring to read.",
      },
      {
        pseudonym: "Sita",
        grade: "Grade 5",
        needs: ["keyboard_only", "listening"],
        preferred_mode: "listen",
        strengths: "Remembers stories clearly when spoken aloud.",
        current_challenge: "Mouse-only controls are not accessible.",
      },
      {
        pseudonym: "Ramesh",
        grade: "Grade 5",
        needs: ["large_high_contrast"],
        preferred_mode: "see",
        strengths: "Explains step-by-step science ideas well.",
        current_challenge: "Small low-contrast text is hard to read.",
      },
      {
        pseudonym: "Anisha",
        grade: "Grade 4",
        needs: ["pictures_steps", "word_meanings"],
        preferred_mode: "see",
        strengths: "Observant and enjoys matching picture cards.",
        current_challenge: "Prefers visual steps and written transcripts over audio.",
      },
      {
        pseudonym: "Bikash",
        grade: "Grade 4",
        needs: ["calm_screen", "extra_time_no_timers"],
        preferred_mode: "read",
        strengths: "Thoughtful and careful when working on one task at a time.",
        current_challenge: "Busy screens with many panels are distracting.",
      },
      {
        pseudonym: "Maya",
        grade: "Grade 5",
        needs: ["simple_nepali", "word_meanings"],
        preferred_mode: "read",
        strengths: "Enjoys learning new vocabulary in both Nepali and English.",
        current_challenge: "Complex English science terms need simple meanings.",
      },
      {
        pseudonym: "Kiran",
        grade: "Grade 6",
        needs: ["very_short_sentences", "large_high_contrast"],
        preferred_mode: "read",
        strengths: "Creative thinker with strong verbal ideas.",
        current_challenge: "Crowded lines of text cause skipping.",
      },
      {
        pseudonym: "Puja",
        grade: "Grade 6",
        needs: ["voice_answers", "large_high_contrast"],
        preferred_mode: "practice",
        strengths: "Confident speaker and enthusiastic in class quizzes.",
        current_challenge: "Small buttons are hard to tap accurately.",
      },
    ];

    const studentIds: { id: number; pseudonym: string; preferred_mode: string }[] = [];
    for (const st of studentSpecs) {
      const [res] = await conn.execute<ResultSetHeader>(
        `INSERT INTO students (class_id, pseudonym, needs, preferences)
         VALUES (?, ?, ?, ?)`,
        [
          classIds[st.grade],
          st.pseudonym,
          JSON.stringify(st.needs),
          JSON.stringify({
            grade: st.grade,
            strengths: st.strengths,
            current_challenge: st.current_challenge,
            preferred_mode: st.preferred_mode,
            teacher_notes: "Demo student profile (synthetic data).",
          }),
        ]
      );
      studentIds.push({
        id: res.insertId,
        pseudonym: st.pseudonym,
        preferred_mode: st.preferred_mode,
      });
    }

    // 5. Insert 6 Lessons + 5 pre-generated Materials each (30 materials total)
    const lessonIds: number[] = [];
    for (const l of LESSONS) {
      const [res] = await conn.execute<ResultSetHeader>(
        `INSERT INTO lessons (class_id, teacher_id, title, subject, grade, source_type, original_text, language)
         VALUES (?, ?, ?, ?, ?, 'paste', ?, 'en')`,
        [classIds[l.grade], teacher1Id, l.title, l.subject, l.grade, l.original_text]
      );
      const lessonId = res.insertId;
      lessonIds.push(lessonId);

      const materialsToInsert: [string, unknown][] = [
        ["easy_read", l.easy_read],
        ["listen", l.listen],
        ["visual", l.visual],
        ["quiz", l.quiz],
        ["teacher_plan", l.teacher_plan],
      ];
      for (const [type, content] of materialsToInsert) {
        await conn.execute(
          `INSERT INTO materials (lesson_id, type, content) VALUES (?, ?, ?)`,
          [lessonId, type, JSON.stringify(content)]
        );
      }
    }

    // 6. Insert 10 days of realistic progress per student (80 rows)
    const modeMap: Record<string, "easy_read" | "listen" | "visual" | "quiz"> = {
      read: "easy_read",
      listen: "listen",
      see: "visual",
      practice: "quiz",
    };

    let progressCount = 0;
    for (let sIdx = 0; sIdx < studentIds.length; sIdx++) {
      const st = studentIds[sIdx];
      for (let dayOffset = 9; dayOffset >= 0; dayOffset--) {
        const lessonId = lessonIds[(sIdx + dayOffset) % lessonIds.length];
        const isQuizDay = dayOffset % 2 === 0;
        const mode = isQuizDay ? "quiz" : (modeMap[st.preferred_mode] ?? "easy_read");
        const score = isQuizDay ? [50, 75, 75, 100, 100][(sIdx + dayOffset) % 5] : null;
        const hints = isQuizDay ? (dayOffset % 3) : 0;

        await conn.execute(
          `INSERT INTO progress (student_id, lesson_id, mode, score, hints_used, created_at)
           VALUES (?, ?, ?, ?, ?, DATE_SUB(NOW(), INTERVAL ? DAY))`,
          [st.id, lessonId, mode, score, hints, dayOffset]
        );
        progressCount++;
      }
    }

    // 7. Insert 3 strengths-based IEP drafts (Aarav, Sita, Ramesh)
    const iepDrafts = [
      {
        studentId: studentIds[0].id,
        plan: {
          strengths: [
            "Shows strong curiosity about nature and science.",
            "Understands ideas quickly through pictures and drawings.",
          ],
          barriers: [
            "Dense, multi-sentence textbook paragraphs create reading fatigue.",
            "Timed quizzes add unnecessary rush.",
          ],
          weekly_goal:
            "Read one short-sentence science lesson using one-sentence-at-a-time mode and complete 3 of 4 practice steps.",
          teaching_methods: [
            "Present one short sentence per screen.",
            "Pair new science terms with visual step cards.",
          ],
          accommodations: [
            "Very short sentences (Easy Read)",
            "Extra time and no timers",
            "Picture step cards",
          ],
          how_we_will_measure_progress: [
            "Count steps understood in untimed practice quizzes.",
            "Check which mode Aarav chooses most comfortably.",
          ],
          family_support_tips: [
            "Talk about everyday nature examples at home (like steam from a kettle).",
            "Celebrate effort and curiosity without rushing.",
          ],
          review_date_suggestion:
            "Review in 2 weeks. A teacher or special educator must review this draft with the family.",
        },
      },
      {
        studentId: studentIds[1].id,
        plan: {
          strengths: [
            "Strong listener who recalls spoken stories accurately.",
            "Confident navigating structured lists with keyboard controls.",
          ],
          barriers: [
            "Visual-only charts without text summaries or tables are inaccessible.",
            "Mouse-only interactions block independent navigation.",
          ],
          weekly_goal:
            "Independently navigate a full lesson using keyboard-only controls and Listen mode.",
          teaching_methods: [
            "Provide spoken audio transcripts alongside screen-reader landmarks.",
            "Use keyboard-navigable radio groups and clear headings.",
          ],
          accommodations: [
            "Keyboard-only navigation with visible focus rings",
            "Listen mode with adjustable speed",
            "Full text transcripts",
          ],
          how_we_will_measure_progress: [
            "Observe independent keyboard navigation through all 4 modes.",
            "Review untimed quiz completion.",
          ],
          family_support_tips: [
            "Listen to short audio stories together and discuss the recap.",
          ],
          review_date_suggestion:
            "Review in 2 weeks. A teacher or special educator must review this draft with the family.",
        },
      },
      {
        studentId: studentIds[2].id,
        plan: {
          strengths: [
            "Explains step-by-step science concepts clearly to peers.",
            "Thrives with structured visual sequences.",
          ],
          barriers: [
            "Small, low-contrast text on crowded pages reduces reading comfort.",
          ],
          weekly_goal:
            "Complete two science lessons using High Contrast + XL text and See mode.",
          teaching_methods: [
            "Provide large, high-contrast cards with clear step numbers.",
            "Use clean layouts with generous spacing.",
          ],
          accommodations: [
            "High-contrast theme and XL text size",
            "Visual step cards with descriptive captions",
          ],
          how_we_will_measure_progress: [
            "Check comfort and accuracy during untimed practice.",
          ],
          family_support_tips: [
            "Use well-lit spaces and large print when reading together at home.",
          ],
          review_date_suggestion:
            "Review in 2 weeks. A teacher or special educator must review this draft with the family.",
        },
      },
    ];

    for (const iep of iepDrafts) {
      const stored = {
        current: iep.plan,
        history: [
          {
            created_at: new Date().toISOString(),
            label: "Initial strengths-based demo draft",
            plan: iep.plan,
          },
        ],
      };
      await conn.execute(
        `INSERT INTO ieps (student_id, content) VALUES (?, ?)`,
        [iep.studentId, JSON.stringify(stored)]
      );
    }

    await conn.commit();

    console.log("\n✅ AashaDhara synthetic demo seed complete!");
    console.log("──────────────────────────────────────────");
    console.log(`users     : ${userIds.length} (1 admin, 2 teachers, 8 demo students)`);
    console.log(`classes   : ${Object.keys(classIds).length} (Demo Community School: Grades 4, 5, 6)`);
    console.log(`students  : ${studentIds.length} (pseudonyms only)`);
    console.log(`lessons   : ${lessonIds.length}`);
    console.log(`materials : ${lessonIds.length * 5} (all 6 lessons pre-generated)`);
    console.log(`progress  : ${progressCount} (10 days per student, demo data)`);
    console.log(`ieps      : ${iepDrafts.length} (Aarav, Sita, Ramesh)`);
    console.log("──────────────────────────────────────────\n");
  } catch (err) {
    await conn.rollback();
    console.error("❌ Seed failed:", err);
    process.exitCode = 1;
  } finally {
    await conn.end();
  }
}

runSeed();
