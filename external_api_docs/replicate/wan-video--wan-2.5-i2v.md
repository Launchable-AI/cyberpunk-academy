## Basic model info

Model name: wan-video/wan-2.5-i2v
Model description: Alibaba Wan 2.5 Image to video generation with background audio


## Model inputs

- image (required): Input image for video generation (string)
- prompt (required): Text prompt for video generation (string)
- negative_prompt (optional): Negative prompt to avoid certain elements (string)
- audio (optional): Audio file (wav/mp3, 3-30s, ≤15MB) for voice/music synchronization (string)
- resolution (optional): Video resolution (string)
- duration (optional): Duration of the generated video in seconds (integer)
- enable_prompt_expansion (optional): If set to true, the prompt optimizer will be enabled (boolean)
- seed (optional): Random seed for reproducible generation (integer)


## Model output schema

{
  "type": "string",
  "title": "Output",
  "format": "uri"
}

If the input or output schema includes a format of URI, it is referring to a file.


## Example inputs and outputs

Use these example outputs to better understand the types of inputs the model accepts, and the types of outputs the model returns:

### Example (https://replicate.com/p/713tgghv6srme0csff699g48wc)

#### Input

```json
{
  "image": "https://replicate.delivery/pbxt/NliewIc4bFNWJIfiDSRMzvozuAl3dLwIx1fldasrYoXpME3g/image.png",
  "prompt": "A figure skater performing in a surreal underground cavern with bioluminescent water",
  "duration": 5,
  "resolution": "720p",
  "negative_prompt": "",
  "enable_prompt_expansion": true
}
```

#### Output

```json
"https://replicate.delivery/xezq/KUdYQBcySHanKZzAiCcz7DRqCZ59QLp6zKUvkzUBDPUueMsKA/tmpyol7xiil.mp4"
```


### Example (https://replicate.com/p/pgez8zj30srme0csfnntv3pvvr)

#### Input

```json
{
  "image": "https://replicate.delivery/pbxt/NlpRMC72jJ4uWKowsRSlRgubC6wU8Gl7Nz815XwhkiGPLDPA/replicate-sailor.jpg",
  "prompt": "A medium shot frames an old sailor, his knitted blue sailor hat casting a shadow over his eyes, a thick grey beard obscuring his chin. He holds his pipe in one hand, gesturing with it towards the churning, grey sea beyond the ship's railing. \"This ocean, it's a force, a wild, untamed might. And she commands your awe, with every breaking light\"",
  "duration": 10,
  "resolution": "720p",
  "negative_prompt": "",
  "enable_prompt_expansion": true
}
```

#### Output

```json
"https://replicate.delivery/xezq/P33ke99FZTTWDKYainJQXizgxr7NxAMBYlK4QemCm0dsigYVA/tmp1l37lz4s.mp4"
```


### Example (https://replicate.com/p/perfdak7yhrma0csfnss0a0ejc)

#### Input

```json
{
  "image": "https://replicate.delivery/pbxt/NlpivUu54o9FoWPXvDy1gjOMPZkcivsBNHMjBAqdB1J21pYk/replicate-prediction-nf1jkhxbbhrm80csfnp8bfwq90.jpg",
  "prompt": "A breaking news ident, followed by a Hispanic TV news presenter excitedly telling us: We interrupt this program to bring you some breaking news... Wan2.5 is now live on Replicate! Back to you Jill.\n\nThe background says \"Wan 2.5 on Replicate\"",
  "duration": 10,
  "resolution": "720p",
  "negative_prompt": "",
  "enable_prompt_expansion": true
}
```

#### Output

```json
"https://replicate.delivery/xezq/nQec5ARx2fnWXE5dRUNwHizbSZ9uH5IXeZSsqF27M7XQWBxqA/tmpho4736hc.mp4"
```


### Example (https://replicate.com/p/yd5n9d58bnrm80csfnyv450byg)

#### Input

```json
{
  "image": "https://replicate.delivery/pbxt/NlptXnAAmnzTzqwnHmJHycXkH1YAB3xhbIQoD7Y3WAIHxZB8/replicate-donkey.jpg",
  "prompt": "{\n  \"style\": \"Night-vision CCTV realism, monochrome low-lux grain, fixed security cam perspective\",\n  \"shot\": {\n    \"duration\": 8,\n    \"composition\": \"static ultra-wide shot, high-mounted CCTV cam (\u22489 m up, 28 mm equiv.), entire forecourt in frame\u2014donkey + baboon never clipped\",\n    \"camera_motion\": \"none (locked)\",\n    \"frame_rate\": \"24 fps\",\n    \"resolution\": \"960 \u00d7 540 simulated feed\",\n    \"film_grain\": \"coarse digital noise, low-light speckle\"\n  },\n  \"timeline\": [\n    {\n      \"time\": \"0\u20132 s\",\n      \"action\": \"Grey donkey enters frame left at calm walking pace; olive baboon sits upright astride just behind withers, gripping short rope around donkey\u2019s neck.\"\n    },\n    {\n      \"time\": \"2\u20136 s\",\n      \"action\": \"Pair crosses front of idle fuel pumps. **Donkey\u2019s back shows slight sag under baboon\u2019s weight; gait shifts to mild lateral sway**. Baboon counter-balances with tail lift and subtle torso lean; occasional head-turn toward minimart.\"\n    },\n    {\n      \"time\": \"6\u20138 s\",\n      \"action\": \"They exit frame right; canopy lights cast elongated twin shadow; camera holds empty forecourt two beats.\"\n    }\n  ],\n  \"subject\": {\n    \"donkey\": {\n      \"appearance\": \"medium-size grey donkey, dusty coat, calm demeanor\",\n      \"physics\": \"hooves strike concrete with realistic cadence; slight spine dip proportional to ~25 kg load\"\n    },\n    \"baboon\": {\n      \"appearance\": \"adult olive baboon (\u224825 kg), seated squarely, grasping rope with both hands\",\n      \"physics\": \"maintains upright posture; tail used as stabiliser; minor torso shifts sync with donkey\u2019s step cycle\"\n    }\n  },\n  \"scene\": {\n    \"location\": \"deserted petrol-station forecourt; pumps dark, minimart shutters down\",\n    \"time_of_day\": \"02:30 AM late night\",\n    \"atmosphere\": \"still air, faint litter rustle, distant highway hum\"\n  },\n  \"lighting\": {\n    \"primary\": \"overhead canopy fluorescents (6000 K), fall-off beyond forecourt\",\n    \"secondary\": \"single street-lamp rear right; creates long dual shadow\"\n  },\n  \"overlay\": {\n    \"timestamp\": \"2025-07-27 02:30:15\",\n    \"position\": \"top-left\",\n    \"style\": \"white monospace digits, semi-transparent 70 %\"\n  },\n  \"audio\": {\n    \"ambient\": \"muted (CCTV feed has no mic)\"\n  },\n  \"color_palette\": {\n    \"mode\": \"desaturated greyscale, slight green tint typical of low-lux CCD\"\n  },\n  \"visual_rules\": {\n    \"prohibited_elements\": [\n      \"baboon dismounted or walking beside donkey\",\n      \"donkey rearing, trotting or cantering (must walk)\",\n      \"cropped silhouettes\u2014full bodies always visible\",\n      \"extra humans, vehicles, or signage overlays\",\n      \"bright advertising graphics or UI elements\"\n    ]\n  }\n}",
  "duration": 5,
  "resolution": "720p",
  "negative_prompt": "",
  "enable_prompt_expansion": true
}
```

#### Output

```json
"https://replicate.delivery/xezq/AdX9KfAKEs1qMidbHzseSmefdOtfIEBg9HrulHeCf6tRzYQsKA/tmpvphmgf3e.mp4"
```


## Model readme

> # Alibaba WAN 2.5 Image-to-Video Model
> 
> Alibaba WAN 2.5 is an advanced image-to-video model on Alibaba Cloud’s DashScope. It generates high-quality videos from images and supports output resolutions of 480p, 720p, and 1080p.
> 
> ## What makes it stand out?
> 
> * More affordable: Wan 2.5 is more streamlined and cost-effective - reducing creator expenses and offering more options.
> * One-pass A/V sync: Wan 2.5 creates a fully synchronized video (audio/voiceover + lip-sync) from a single, well-structured prompt - no separate recording or manual alignment required.
> * Multilingual friendly: Wan 2.5 reliably processes like Chinese prompts for A/V-synced videos.
> * Longer duration & more video size options: Wan 2.5 delivers up to 10 seconds and 6 aspect/size options, enabling more storytelling room and publishing flexibility.
> * Custom Voice: Add your own audio or let the model generate one for you. Plug-and-play, easy to swap!
> 
> ## Designed For
> * Marketing teams: Fast, polished demos/tutorials—low cost, consistent style.
> * Global enterprises: Multilingual, lip-synced videos with subtitles for efficient localization.
> * Storytellers & YouTubers: Immersive narratives while maintaining cadence and quality—driving growth.
> * Corporate training teams: HD videos over docs—clearer key points, better communication.
> * Custom Voice: Add your own audio or let the model generate one for you. Plug-and-play, easy to swap!


