const 【entity-express¦canonical_name=express】 = require('【entity-express¦canonical_name=express】');
const multer = require('multer');
const app = 【entity-express¦canonical_name=express】();
const upload = multer({ dest: 'uploads/' });

const OWNER_EMAIL = "tera-email@gmail.com";
const OWNER_CODE = "TOON-OWNER-123";

app.use(【entity-express¦canonical_name=express】.static('public'));
app.use(【entity-express¦canonical_name=express】.json());

app.post('/api/generate-video', upload.single('image'), async (req, res) => {
  const { prompt, story, videoSize, userEmail, ownerCode } = req.body;
  const image = req.file;
  const isOwner = (userEmail === OWNER_EMAIL && ownerCode === OWNER_CODE);
  let maxDuration = isOwner ? 300 : 10;

  if (!image) return res.json({ success: false, message: "Bhai, pehle Image dalo!" });
  if (!story) return res.json({ success: false, message: "Bhai, pehle Story do!" });
  if (!videoSize) return res.json({ success: false, message: "Bhai, pehle Size chuno! 16:9 ya 9:16?" });

  let finalPrompt = prompt || story;
  res.json({ success: true, message: "Video ban rahi hai bhai!", finalPrompt, maxDuration, videoSize });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("Toontagram chal raha hai - " + PORT));
