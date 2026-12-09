// TOONTAGRAM - Step 1 - Owner + Lock System
const 【entity-express¦canonical_name=express】 = require('【entity-express¦canonical_name=express】');
const multer = require('multer');
const app = 【entity-express¦canonical_name=express】();
const upload = multer({ dest: 'uploads/' });

// 👇 OWNER KI PEHCHAN - Ye code sirf tujhe pata hoga
const OWNER_EMAIL = "tera-email@gmail.com";
const OWNER_CODE = "TOON-OWNER-123"; // Tu isko badal lena

// 👇 HAR TARAH KE CHARACTERS - Miora jaisa
const CHARACTERS = {
  baby: "cute 3D baby cartoon, big eyes, colourful clothes",
  sher: "cute 3D lion cartoon, friendly",
  bandar: "funny 3D monkey cartoon, dancing",
  dog: "cute 3D puppy cartoon",
  cat: "cute 3D cat cartoon",
  superhero: "3D superhero cartoon, colourful suit"
};

// 👇 HAR TARAH KI LOCATIONS
const LOCATIONS = {
  jungle: "dense green jungle, colourful birds",
  beach: "beautiful blue beach, sand",
  gaon: "indian village, khet, ghar",
  city: "big colourful city, lights",
  space: "colourful space, stars"
};

app.use(express.static('public'));
app.use(express.json());

app.post('/api/generate-video', upload.single('image'), async (req, res) => {
  const { prompt, story, character, location, videoSize, userEmail, ownerCode } = req.body;
  const image = req.file;

  // 1. OWNER HAI YA USER? CHECK KARO
  const isOwner = (userEmail === OWNER_EMAIL && ownerCode === OWNER_CODE);
  let maxDuration = 10; // User ke liye 10 sec
  if (isOwner) maxDuration = 300; // Owner ke liye 5 minute = 300 sec

  // 2. LOCK - Image + Story zaroori hai
  if (!image) return res.json({ success: false, message: "Bhai, pehle Image dalo! Bina Image ke video nahi banegi." });
  if (!story) return res.json({ success: false, message: "Bhai, pehle Story do! Bina Story ke video nahi banegi." });
  if (!videoSize) return res.json({ success: false, message: "Bhai, pehle Size chuno! 16:9 ya 9:16?" });

  // 3. Prompt khali hai to Story ko hi Prompt bana do
  let finalPrompt = prompt || story;

  // 4. Character + Location jodo - Taaki har baar nayi video bane
  if (CHARACTERS[character]) finalPrompt += ", " + CHARACTERS[character];
  if (LOCATIONS[location]) finalPrompt += " in " + LOCATIONS[location];

  console.log("Owner hai?", isOwner, "Prompt:", finalPrompt, "Size:", videoSize, "Time:", maxDuration);

  // Yahan se aage GPU / Free AI ko call jayega
  res.json({ success: true, message: "Video ban rahi hai bhai!", finalPrompt, maxDuration, videoSize });
});

app.listen(3000, () => console.log("Toontagram chal raha hai"));
