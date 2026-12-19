/*
  Everything on the site comes from this file.

  Drawings
  - Put image files (jpg/png/webp) and timelapse videos (mp4/webm) in assets/art/.
  - src:   path to the finished image. Leave it out to show a placeholder sketch.
  - video: path to the timelapse (iPad pieces). Adds a "Play timelapse" button.
  - ratio: width / height of the image, so the page doesn't jump while it loads.
  - note:  the handwritten line under the drawing. Keep it short.
  - year:  optional; shown after the note.
  Each piece gets its own page in the sketchbook, in the order listed here.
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
    art("portrait-25", "Wind in her hair", "graphite", 0.87),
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
    art("portrait-03", "Profile, hair tied back", "graphite"),
    art("portrait-19", "Smiling man", "charcoal", 1.33),
    art("portrait-07", "Young soldier", "pen and graphite", 1.3),
    art("portrait-04", "Line study", "pencil line drawing", 1.33),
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
  // art("digital-06", "Scream", "Procreate", 0.75, "assets/art/scream-timelapse.mp4")
  ipad: [
    art("digital-06", "Scream", "Procreate"),
    art("digital-01", "Frown", "Procreate"),
    art("digital-04", "The red room", "Procreate", 0.73),
    art("digital-05", "Grin in the dark", "Procreate"),
    art("digital-02", "Girl with glasses", "Procreate", 0.73),
    art("digital-03", "Eye study", "Procreate, pencil brush", 0.9),
    art("digital-07", "Eclipse", "Procreate"),
  ],

  // Newest first. Years are when each repository was started.
  projects: [
    {
      title: "Commonplace",
      year: 2026,
      summary: "A word book for readers. Save the words you meet, look them up again later, and get quizzed on the ones you keep forgetting; the quiz picks words by how often you miss them, and Gemini grades typed answers.",
      stack: ["TypeScript", "Postgres", "Gemini"],
      links: [{ label: "Code", href: "https://github.com/ArmaanSeth/commonplace" }, { label: "Live site", href: "https://commonplace-six-ruby.vercel.app" }],
    },
    {
      title: "Perplexity Lite",
      year: 2024,
      summary: "A small answer engine in the style of Perplexity. It searches the web, reads what it finds and answers with the sources it used.",
      stack: ["Python", "LangGraph", "Gemini", "Tavily"],
      links: [{ label: "Code", href: "https://github.com/ArmaanSeth/Perplexity-Lite" }, { label: "Live site", href: "https://perplexity-lite.onrender.com/" }],
    },
    {
      title: "Multimodal RAG",
      year: 2024,
      summary: "Ask questions about a PDF's text, images and tables together, not just its words. Built and tested on a short human-anatomy document.",
      stack: ["Python", "LangChain", "Gemini", "Streamlit"],
      links: [{ label: "Code", href: "https://github.com/ArmaanSeth/MultimodelRAG" }, { label: "Live site", href: "https://armaanseth-multimodelrag-app-8twekk.streamlit.app/" }],
    },
    {
      title: "MineBot",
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
      year: 2024,
      summary: "A Chrome extension that summarises the YouTube video you're watching and can post the summary as a comment.",
      stack: ["JavaScript", "Python"],
      links: [{ label: "Code", href: "https://github.com/ArmaanSeth/Youtube-Summary-Extension" }],
    },
    {
      title: "ChatPDF",
      year: 2023,
      summary: "Upload several PDFs and ask questions across all of them. A retrieval-augmented chatbot, and my most-starred repository, with over 130 stars.",
      stack: ["Python", "RAG"],
      links: [{ label: "Code", href: "https://github.com/ArmaanSeth/ChatPDF" }],
    },
    {
      title: "FarmAid",
      year: 2023,
      summary: "A web platform for farmers: crop recommendations from soil conditions, plant disease detection from leaf photos, and fertiliser advice.",
      stack: ["TensorFlow", "Keras", "Node.js"],
      links: [{ label: "Code", href: "https://github.com/ArmaanSeth/FarmAid" }, { label: "Live site", href: "https://farmaid.onrender.com/" }],
    },
  ],

  about: [
    "I'm Armaan, from New Delhi. I studied Computer Science with a major in AI and machine learning at Maharaja Surajmal Institute of Technology, and most of what I build sits there: language models, retrieval, and small tools that make them useful.",
    "Drawing started as a break from screens and turned into a habit. Mostly portraits, in graphite in a spiral sketchbook, and some painted on the iPad in Procreate. Both kinds of work start with rough construction lines and get rebuilt until they look right.",
  ],
  tools: {
    "I draw with": ["Graphite pencils", "Charcoal", "A spiral sketchbook", "Procreate on iPad"],
    "I build with": ["Python", "LangChain and LangGraph", "Hugging Face and fine-tuning", "TensorFlow and OpenCV", "TypeScript and Node.js"],
  },

};
