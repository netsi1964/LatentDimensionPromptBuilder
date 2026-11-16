/**
 * Display translations for the preset library.
 *
 * The canonical preset data lives in examples/dimensions.json and is written in
 * English. The UI is translated, so the title and description shown in the
 * preset cards and the loaded-profile bar are looked up here by preset id.
 *
 * A preset without a translation falls back to its English text, which keeps
 * hand-added presets usable without touching this file. The key set of every
 * locale is asserted by tests/preset-text.test.js.
 */
export const PRESET_TEXT = {
  da: {
    "cartoon-ish-talk": {
      title: "Tegneseriestil (samtale)",
      description:
        "En tilpasset stilkonfiguration oprettet med Latent Dimension Prompt Builder.",
    },
    "skagen-style": {
      title: "Eksempel: Skagensmalernes kunstneriske stil",
      description:
        "Denne profil fanger de visuelle og følelsesmæssige dimensioner i skagensmalernes stil: naturligt lys, realisme i hverdagen, kystemer og et subtilt samspil mellem mennesker og natur.",
    },
    "photoshop-styled": {
      title: "Eksempel: Photoshop-agtig styling",
      description: "Bruger mest farveændringer.",
    },
    "image-style": {
      title: "Dimensioner i billedstil",
      description:
        "Analyseret ud fra et tilfældigt smartphonebillede taget i Danmark.",
    },
    "john-cleese-humor": {
      title: "John Cleese-stil humor",
      description:
        "Analyseret ud fra John Cleeses komediestil med fokus på kynisme og tvetydige pointerner. Perfekt til at skabe vittig, let kynisk humor.",
    },
    "website-design": {
      title: "Dimensioner i webdesign",
      description:
        "Analyseret ud fra et moderne webdesign med fokus på visuel hierarki og brugeroplevelse.",
    },
    "jazz-music-style": {
      title: "Analyse af jazzstil",
      description:
        "Analyseret ud fra klassiske jazzkompositioner med fokus på rytme, improvisation og harmonisk kompleksitet. Perfekt til at skabe musikinspireret indhold.",
    },
    "scandinavian-interior": {
      title: "Skandinavisk interiørdesign",
      description:
        "Analyseret ud fra nordiske principper for interiørdesign med vægt på minimalisme, funktionalitet og naturlige materialer. Perfekt til at skabe rolige, elegante rum.",
    },
    "vintage-fashion": {
      title: "Vintage mode",
      description:
        "Analyseret ud fra 1950'ernes vintage mode med vægt på klassiske silhuetter, kvalitetsmaterialer og tidløs elegance. Perfekt til at skabe sofistikerede, retro-inspirerede looks.",
    },
    "renaissance-painting": {
      title: "Renæssancemaleri",
      description:
        "Analyseret ud fra klassisk renæssancekunst med vægt på realistisk gengivelse, mesterlig teknik og klassisk komposition. Perfekt til at skabe sofistikeret, historisk inspireret kunst.",
    },
    "noir-literature": {
      title: "Noir-litteratur",
      description:
        "Analyseret ud fra klassisk noir-fiktion med vægt på mørk atmosfære, moralsk tvetydighed og psykologisk dybde. Perfekt til at skabe medrivende, skyggefulde fortællinger.",
    },
    "aesthetic-face-profile": {
      title: "Eksempel: Hvad gør et ansigt smukt?",
      description:
        "Dette eksempel fanger 20 latente dimensioner, der bidrager til oplevet ansigtsskønhed baseret på symmetri, harmoni, udtryk og subtile trækvaliteter. Hver dimension har midterkategorier og trinvise gradueringer fra lav til høj.",
    },
    "A-company-corporate-language": {
      title: "Eksempel: Et virksomhedssprog",
      description:
        "Denne profil fanger de tone-, stil- og kommunikationsdimensioner, der er typiske for en virksomheds sprog: professionelt, innovativt, samarbejdsorienteret og teknologisk fremadrettet — men stadig menneskeligt og indbydende.",
    },
    "cartoon-styles": {
      title: "Tegneseriestile",
      description:
        "Stiliseret tegneseriescene med rent linjearbejde, flad skygge, udtryksfulde figurer og et legende tech-udtryk.",
    },
    "coastal-cartoon-poster": {
      title: "Kysttegneserie-plakat",
      description:
        "En flad, finurlig kystscene med synlige penselstrøg, grafiske plakatelementer og livlige dyr.",
    },
  },
  es: {
    "cartoon-ish-talk": {
      title: "Estilo de dibujo animado (conversación)",
      description:
        "Una configuración de estilo personalizada creada con Latent Dimension Prompt Builder.",
    },
    "skagen-style": {
      title: "Ejemplo: estilo artístico de los pintores de Skagen",
      description:
        "Este perfil captura las dimensiones visuales y emocionales del estilo de los pintores daneses de Skagen: luz natural, realismo en la vida cotidiana, paisajes costeros y una sutil interacción entre las personas y la naturaleza.",
    },
    "photoshop-styled": {
      title: "Ejemplo: estilo tipo Photoshop",
      description: "Usa principalmente modificaciones de color.",
    },
    "image-style": {
      title: "Dimensiones del estilo de imagen",
      description:
        "Analizado a partir de una imagen aleatoria de móvil tomada en Dinamarca.",
    },
    "john-cleese-humor": {
      title: "Humor al estilo John Cleese",
      description:
        "Analizado a partir del estilo cómico de John Cleese, centrado en el cinismo y la ambigüedad del remate. Perfecto para crear un humor ingenioso y ligeramente cínico.",
    },
    "website-design": {
      title: "Dimensiones del diseño web",
      description:
        "Analizado a partir de un diseño web moderno, centrado en la jerarquía visual y los elementos de experiencia de usuario.",
    },
    "jazz-music-style": {
      title: "Análisis del estilo jazz",
      description:
        "Analizado a partir de composiciones clásicas de jazz, centrado en el ritmo, la improvisación y la complejidad armónica. Perfecto para generar contenido inspirado en la música.",
    },
    "scandinavian-interior": {
      title: "Diseño de interiores escandinavo",
      description:
        "Analizado a partir de principios nórdicos de diseño de interiores, con énfasis en el minimalismo, la funcionalidad y los materiales naturales. Perfecto para crear espacios tranquilos y elegantes.",
    },
    "vintage-fashion": {
      title: "Estilo vintage",
      description:
        "Analizado a partir de la moda vintage de los años 50, con énfasis en siluetas clásicas, materiales de calidad y elegancia atemporal. Perfecto para crear looks sofisticados de inspiración retro.",
    },
    "renaissance-painting": {
      title: "Estilo de pintura renacentista",
      description:
        "Analizado a partir de obras clásicas del Renacimiento, con énfasis en la representación realista, la técnica magistral y la composición clásica. Perfecto para crear arte sofisticado de inspiración histórica.",
    },
    "noir-literature": {
      title: "Estilo de literatura negra",
      description:
        "Analizado a partir de la ficción negra clásica, con énfasis en la atmósfera oscura, la ambigüedad moral y la profundidad psicológica. Perfecto para crear narrativas cautivadoras y sombrías.",
    },
    "aesthetic-face-profile": {
      title: "Ejemplo: ¿qué hace bello un rostro?",
      description:
        "Este ejemplo captura 20 dimensiones latentes que contribuyen a la belleza facial percibida según la simetría, la armonía, la expresión y cualidades sutiles de los rasgos. Cada dimensión incluye valores de categoría intermedios y gradaciones estructuradas de menor a mayor.",
    },
    "A-company-corporate-language": {
      title: "Ejemplo: el lenguaje corporativo de una empresa",
      description:
        "Este perfil captura las dimensiones de tono, estilo y comunicación típicas del lenguaje corporativo de una empresa: profesional, innovador, colaborativo y orientado a la tecnología, pero humano y acogedor.",
    },
    "cartoon-styles": {
      title: "Estilos de dibujo animado",
      description:
        "Escena de dibujo animado estilizada con líneas limpias, sombreado plano, personajes expresivos y un aire tecnológico y lúdico.",
    },
    "coastal-cartoon-poster": {
      title: "Póster costero de dibujos animados",
      description:
        "Una escena costera plana y caprichosa con pinceladas visibles, elementos gráficos de cartel y fauna animada.",
    },
  },
  zh: {
    "cartoon-ish-talk": {
      title: "卡通风格（对话）",
      description: "使用潜在维度提示词构建器创建的自定义风格配置。",
    },
    "skagen-style": {
      title: "示例：斯卡恩画派的艺术风格",
      description:
        "此配置捕捉了丹麦斯卡恩画家风格的视觉与情感维度：自然光、日常生活中的写实、海岸场景，以及人物与自然之间微妙的互动。",
    },
    "photoshop-styled": {
      title: "示例：类似 Photoshop 的风格处理",
      description: "主要使用色彩调整。",
    },
    "image-style": {
      title: "图像风格维度",
      description: "基于一张在丹麦随机拍摄的智能手机照片分析。",
    },
    "john-cleese-humor": {
      title: "约翰·克里斯式幽默",
      description:
        "基于约翰·克里斯的喜剧风格分析，聚焦于犬儒主义与包袱的模糊性。非常适合创造机智、略带犬儒的幽默。",
    },
    "website-design": {
      title: "网页设计维度",
      description:
        "基于一个现代网页设计分析，聚焦于视觉层级与用户体验要素。",
    },
    "jazz-music-style": {
      title: "爵士风格分析",
      description:
        "基于经典爵士乐作品分析，聚焦于节奏、即兴与和声复杂度。非常适合生成受音乐启发的内容。",
    },
    "scandinavian-interior": {
      title: "斯堪的纳维亚室内设计",
      description:
        "基于北欧室内设计原则分析，强调极简、功能性与天然材料。非常适合营造宁静优雅的空间。",
    },
    "vintage-fashion": {
      title: "复古时尚风格",
      description:
        "基于 1950 年代复古时尚分析，强调经典廓形、优质面料与永恒优雅。非常适合打造精致、复古灵感的造型。",
    },
    "renaissance-painting": {
      title: "文艺复兴绘画风格",
      description:
        "基于经典文艺复兴作品分析，强调写实表现、精湛技法与古典构图。非常适合创作精致、具有历史灵感的艺术。",
    },
    "noir-literature": {
      title: "黑色文学风格",
      description:
        "基于经典黑色小说分析，强调阴暗氛围、道德模糊与心理深度。非常适合创作引人入胜的幽暗叙事。",
    },
    "aesthetic-face-profile": {
      title: "示例：什么让一张脸美丽？",
      description:
        "此示例捕捉了 20 个影响面部美感感知的潜在维度，基于对称、和谐、表情与细微特征品质。每个维度都包含中间档类别值与由低到高的分级。",
    },
    "A-company-corporate-language": {
      title: "示例：一家公司的企业语言",
      description:
        "此配置捕捉了企业语言中典型的语气、风格与沟通维度：专业、创新、协作、面向技术，同时保持人性与亲和。",
    },
    "cartoon-styles": {
      title: "卡通风格",
      description:
        "风格化的卡通场景，线条干净、平涂阴影、角色表情丰富，并带有俏皮的科技感。",
    },
    "coastal-cartoon-poster": {
      title: "海岸卡通海报",
      description:
        "一幅扁平而俏皮的海岸场景，带有可见笔触、平面海报元素和活泼的动物。",
    },
  },
};

/**
 * Categories are author data too. Unknown or custom categories fall through
 * unchanged, so a hand-written category never disappears.
 */
const CATEGORY_TEXT = {
  da: {
    Custom: "Tilpasset",
    "Art Style": "Kunststil",
    Photography: "Fotografi",
    Comedy: "Komedie",
    "Web Design": "Webdesign",
    Music: "Musik",
    "Interior Design": "Interiørdesign",
    Fashion: "Mode",
    Art: "Kunst",
    Literature: "Litteratur",
    "Human Perception": "Menneskelig perception",
    "Corporate Language": "Virksomhedssprog",
    Visual: "Visuel",
    Illustration: "Illustration",
  },
  es: {
    Custom: "Personalizado",
    "Art Style": "Estilo artístico",
    Photography: "Fotografía",
    Comedy: "Comedia",
    "Web Design": "Diseño web",
    Music: "Música",
    "Interior Design": "Diseño de interiores",
    Fashion: "Moda",
    Art: "Arte",
    Literature: "Literatura",
    "Human Perception": "Percepción humana",
    "Corporate Language": "Lenguaje corporativo",
    Visual: "Visual",
    Illustration: "Ilustración",
  },
  zh: {
    Custom: "自定义",
    "Art Style": "艺术风格",
    Photography: "摄影",
    Comedy: "喜剧",
    "Web Design": "网页设计",
    Music: "音乐",
    "Interior Design": "室内设计",
    Fashion: "时尚",
    Art: "艺术",
    Literature: "文学",
    "Human Perception": "人类感知",
    "Corporate Language": "企业语言",
    Visual: "视觉",
    Illustration: "插画",
  },
};

export function presetCategoryText(category, locale) {
  const value = typeof category === "string" ? category.trim() : "";
  return CATEGORY_TEXT[locale]?.[value] || value;
}

/**
 * Translated title or description for a preset; the English source is the
 * fallback so a hand-added preset never renders blank.
 */
export function presetText(preset, field, locale) {
  if (!preset || (field !== "title" && field !== "description")) return "";
  const translated = PRESET_TEXT[locale]?.[preset.id]?.[field];
  if (typeof translated === "string" && translated.trim().length > 0) {
    return translated;
  }
  return typeof preset[field] === "string" ? preset[field] : "";
}
