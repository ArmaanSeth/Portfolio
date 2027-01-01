/*
  Everything on the site comes from this file, except what arrives by itself:
  new drawings from Pinterest and new projects from GitHub go into auto.js (see README).

  Drawings
  - Put image files (jpg/png/webp) and timelapse videos (mp4/webm) in assets/art/.
  - src:   path to the finished image. Leave it out to show a placeholder sketch.
  - video: path to the timelapse (iPad pieces). Adds a "Play timelapse" button.
  - ratio: width / height of the image, so the page doesn't jump while it loads.
  - note:  the handwritten line under the drawing. Keep it short.
  - year:  optional; shown after the note.
  Each piece gets its own page in the sketchbook, in the order listed here.
  Drawings that are also on Pinterest are listed in tools/update/pins.json; they leave the site when their pin is deleted.
  Small thumbnails for the contents pages live in assets/art/thumbs/ with the same file name.
*/
function art(file, title, note, ratio = 0.75, video) {
  return { src: `assets/art/${file}.jpg`, thumb: `assets/art/thumbs/${file}.jpg`, title, note, ratio, video };
}

window.PORTFOLIO = {
  name: "Armaan Seth",
  tagline: "Portraits in graphite and Procreate. Machine learning and software, the rest of the time.",
  quote: "The real voyage of discovery consists not in seeking new landscapes, but in having new eyes",

  email: "seth.armaanseth@gmail.com",
  links: [
    { label: "Instagram", href: "https://www.instagram.com/seth.armaanseth/" },
    { label: "Pinterest", href: "https://pin.it/1H7cUYxVl" },
    { label: "GitHub", href: "https://github.com/ArmaanSeth" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/armaan-seth-297195220/" },
    { label: "Hugging Face", href: "https://huggingface.co/ArmaanSeth" },
    { label: "Kaggle", href: "https://www.kaggle.com/armaanseth6702" },
    { label: "Medium", href: "https://medium.com/@seth.armaanseth" },
  ],

  // Graphite, in the spiral sketchbook. Listed in the order the pages appear.
  paper: [
    art("portrait-08", "Old woman with earrings", "graphite, sketchbook"),
    art("portrait-16", "Bald man", "graphite and charcoal"),
    art("portrait-21", "Old man in a flat cap", "graphite"),
    art("portrait-13", "Laughing", "graphite, sketchbook"),
    art("portrait-06", "Man in half shadow", "graphite"),
    art("portrait-15", "Woman in a starred dress", "graphite, sketchbook"),
    art("portrait-18", "Long wavy hair", "graphite"),
    art("portrait-20", "Grin", "graphite"),
    art("portrait-09", "Old man in a suit", "graphite, sketchbook"),
    art("portrait-22", "Child with a book", "graphite"),
    art("portrait-25", "Wind in her hair", "graphite", 0.868),
    art("portrait-01", "Young man", "graphite"),
    art("portrait-11", "Smiling, scarf", "graphite, sketchbook"),
    art("portrait-10", "Looking up", "graphite, sketchbook"),
    art("portrait-02", "Head tilted back", "graphite, sketchbook"),
    art("portrait-05", "Looking away", "graphite"),
    art("portrait-12", "Older man in uniform", "graphite"),
    art("portrait-14", "Steady stare", "graphite"),
    art("portrait-17", "Girl with a bun", "graphite"),
    art("portrait-23", "Hair pinned up", "graphite"),
    art("portrait-24", "Half smile", "graphite"),
    art("portrait-26", "Man in black", "graphite"),
    art("portrait-27", "Sidelong look", "graphite"),
    art("portrait-28", "Man in a suit", "graphite"),
    art("portrait-29", "Girl with a braid", "graphite"),
    art("portrait-30", "Man in a loose tie", "graphite"),
    art("portrait-31", "Smile, leather jacket", "graphite"),
    art("portrait-32", "Long dark hair", "graphite"),
    art("portrait-33", "Old man in a woollen hat", "graphite"),
    art("portrait-34", "Smoking", "graphite"),
    art("portrait-35", "Two studies", "graphite", 1.333),
    art("portrait-03", "Profile, hair tied back", "graphite"),
    art("portrait-19", "Smiling man", "charcoal", 1.333),
    art("portrait-07", "Young soldier", "pen and graphite", 1.3),
    art("portrait-04", "Line study", "pencil line drawing", 1.333),
    art("portrait-36", "Boy in round glasses", "pencil line drawing"),
    art("portrait-37", "Girl with headphones", "pencil line drawing"),
    art("portrait-38", "Head back, round glasses", "pencil line drawing"),
    art("sketch-01", "Sleeping kitten", "graphite"),
    art("sketch-02", "Sparrow taking off", "graphite"),
    art("sketch-03", "Puppy", "graphite"),
    art("sketch-04", "Cheetah", "graphite"),
  ],

  // How the Procreate section looks:
  //   "device" an iPad lying on a sketchbook page, with a gallery
  //   "desk"   the sketchbook closes and the iPad is set down on it
  //   "pages"  each piece gets its own sketchbook page, like the graphite work
  // To compare without editing, add ?ipad=desk (or device, pages) to the address.
  ipadView: "desk",

  // Procreate. Add a video to show a "Play timelapse" button, e.g.
  // art("digital-06", "Scream", "Procreate", 0.749, "assets/art/scream-timelapse.mp4")
  ipad: [
    art("digital-06", "Scream", "Procreate", 0.749),
    art("digital-01", "Frown", "Procreate", 0.748),
    art("digital-04", "The red room", "Procreate", 0.726),
    art("digital-05", "Grin in the dark", "Procreate", 0.749),
    art("digital-02", "Girl with glasses", "Procreate", 0.731),
    art("digital-03", "Eye study", "Procreate, pencil brush", 0.902),
    art("digital-07", "Eclipse", "Procreate", 0.749),
  ],

  // Which side the project pictures sit on: "left", "right" or "alternate".
  // To compare without editing, add ?pictures=right (or left, alternate) to the address.
  projectPictures: "alternate",

  // Newest first. Years are when each repository was started. image: a screenshot in assets/projects/,
  // used until the project's README has one of its own (see README).
  projects: [
    {
      title: "Commonplace",
      image: "assets/projects/commonplace.webp",
      year: 2026,
      summary: "A word book for readers. Save the words you meet, look them up again later, and get quizzed on the ones you keep forgetting; the quiz picks words by how often you miss them, and Gemini grades typed answers.",
      stack: ["TypeScript", "Postgres", "Gemini"],
      links: [{ label: "Code", href: "https://github.com/ArmaanSeth/commonplace" }, { label: "Live site", href: "https://commonplace-six-ruby.vercel.app" }],
    },
    {
      title: "Perplexity Lite",
      image: "assets/projects/perplexity-lite.webp",
      year: 2024,
      summary: "A small answer engine in the style of Perplexity. It searches the web, reads what it finds and answers with the sources it used.",
      stack: ["Python", "LangGraph", "Gemini", "Tavily"],
      links: [{ label: "Code", href: "https://github.com/ArmaanSeth/Perplexity-Lite" }, { label: "Live site", href: "https://perplexity-lite.onrender.com/" }],
    },
    {
      title: "Multimodal RAG",
      image: "assets/projects/multimodal-rag.webp",
      year: 2024,
      summary: "Ask questions about a PDF's text, images and tables together, not just its words. Built and tested on a short human-anatomy document.",
      stack: ["Python", "LangChain", "Gemini", "Streamlit"],
      links: [{ label: "Code", href: "https://github.com/ArmaanSeth/MultimodelRAG" }, { label: "Live site", href: "https://armaanseth-multimodelrag-app-8twekk.streamlit.app/" }],
    },
    {
      title: "MineBot",
      image: "assets/projects/minebot.webp",
      year: 2024,
      summary: "A chatbot for India's mining acts, rules and regulations. Ask in plain language and get answers drawn from the legal texts.",
      stack: ["Python", "NLP"],
      links: [{ label: "Code", href: "https://github.com/ArmaanSeth/MineBot" }],
    },
    {
      title: "Mental health counselling model",
      year: 2024,
      summary: "Meta's Llama 2 (7B chat) fine-tuned on counselling conversations, to answer people who are struggling with more care.",
      stack: ["Python", "Llama 2", "Hugging Face"],
      links: [{ label: "Code", href: "https://github.com/ArmaanSeth/MentalHealthCounselling" }],
    },
    {
      title: "YouTube summary extension",
      image: "assets/projects/youtube-summary.webp",
      year: 2024,
      summary: "A Chrome extension that summarises the YouTube video you're watching and can post the summary as a comment.",
      stack: ["JavaScript", "Python"],
      links: [{ label: "Code", href: "https://github.com/ArmaanSeth/Youtube-Summary-Extension" }],
    },
    {
      title: "ChatPDF",
      image: "assets/projects/chatpdf.webp",
      year: 2023,
      summary: "Upload several PDFs and ask questions across all of them. A retrieval-augmented chatbot, and my most-starred repository.",
      stack: ["Python", "RAG"],
      links: [{ label: "Code", href: "https://github.com/ArmaanSeth/ChatPDF" }],
    },
    {
      title: "FarmAid",
      image: "assets/projects/farmaid.webp",
      year: 2023,
      summary: "A web platform for farmers: crop recommendations from soil conditions, plant disease detection from leaf photos, and fertiliser advice.",
      stack: ["TensorFlow", "Keras", "Node.js"],
      links: [{ label: "Code", href: "https://github.com/ArmaanSeth/FarmAid" }, { label: "Live site", href: "https://farmaid.onrender.com/" }],
    },
    {
      title: "HealthCare",
      image: "assets/projects/healthcare.webp",
      year: 2023,
      summary: "Predicts diseases from lab reports, for when a doctor isn't at hand. Built in a team of four.",
      stack: ["JavaScript", "Machine learning"],
      links: [{ label: "Code", href: "https://github.com/AsyncGuys/HealthCare-web" }, { label: "Live site", href: "https://health-care-web-umfn-alz6bffc4-access-denied69.vercel.app/" }],
    },
  ],

  photo: "assets/me.webp",
  about: [
    "I'm Armaan, from New Delhi. I draw portraits, and I build software with language models.",
    "I studied Computer Science at Maharaja Surajmal Institute of Technology, with a major in AI and machine learning. Most of what I build helps people get answers out of things that are slow to read: a stack of PDFs, India's mining laws, a long video.",
    "The drawings are mostly graphite, in a spiral sketchbook like this one, and the rest are painted in Procreate on the iPad. Nearly always faces, and now and then an animal.",
  ],
  // "Lately", next to these two on the About page, fills itself in: the newest drawing and the newest project.
  tools: {
    "I draw with": "Graphite pencils, charcoal, and Procreate on the iPad.",
    "I build with": "Python, LangChain and LangGraph, Hugging Face, TensorFlow, OpenCV, TypeScript and Node.js.",
  },

};
