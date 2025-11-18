## Basic model info

Model name: black-forest-labs/flux-kontext-dev
Model description: Open-weight version of FLUX.1 Kontext


## Model inputs

- prompt (required): Text description of what you want to generate, or the instruction on how to edit the given image. (string)
- input_image (required): Image to use as reference. Must be jpeg, png, gif, or webp. (string)
- aspect_ratio (optional): Aspect ratio of the generated image. Use 'match_input_image' to match the aspect ratio of the input image. (string)
- num_inference_steps (optional): Number of inference steps (integer)
- guidance (optional): Guidance scale for generation (number)
- seed (optional): Random seed for reproducible generation. Leave blank for random. (integer)
- output_format (optional): Output image format (string)
- output_quality (optional): Quality when saving the output images, from 0 to 100. 100 is best quality, 0 is lowest quality. Not relevant for .png outputs (integer)
- disable_safety_checker (optional): Disable NSFW safety checker (boolean)
- go_fast (optional): Make the model go fast, output quality may be slightly degraded for more difficult prompts (boolean)


## Model output schema

{
  "type": "string",
  "title": "Output",
  "format": "uri"
}

If the input or output schema includes a format of URI, it is referring to a file.


## Example inputs and outputs

Use these example outputs to better understand the types of inputs the model accepts, and the types of outputs the model returns:

### Example (https://replicate.com/p/stxx1vbb6srma0cqpa7amwfwrr)

#### Input

```json
{
  "prompt": "Change the car color to red, turn the headlights on",
  "go_fast": true,
  "guidance": 2.5,
  "input_image": "https://replicate.delivery/pbxt/N5YURZv4ifaW2bMwU7hmrwzgtxf99DTQXpBeobLt1O7dEc3h/pexels-jmark-253096.jpg",
  "aspect_ratio": "match_input_image",
  "output_format": "jpg",
  "output_quality": 80,
  "num_inference_steps": 30
}
```

#### Output

```json
"https://replicate.delivery/xezq/jqLBwXkoF7JSKVMLOeTmUSxSW3fYe4SSEwHHl3Dyq9hb2R2pA/output.jpg"
```


### Example (https://replicate.com/p/93sf7b5egsrm80cqpaeshaffew)

#### Input

```json
{
  "prompt": "Remove the thing from her face",
  "go_fast": true,
  "guidance": 2.5,
  "input_image": "https://replicate.delivery/pbxt/N5ZSEFyKwWspeBToQfG3IVZWhgMG3J0BagA6AmgTQnb0ln85/replicate-prediction-4kdj1m1wddrm80cq315b9tz3f8.png",
  "aspect_ratio": "match_input_image",
  "output_format": "webp",
  "output_quality": 80,
  "num_inference_steps": 30
}
```

#### Output

```json
"https://replicate.delivery/xezq/jOwnqUyerFUjXqIbtsPdhmRyow2fKrqeagUwOvDDe24OrksTB/output.webp"
```


### Example (https://replicate.com/p/372tkyerwdrme0cqpaes5tnq6m)

#### Input

```json
{
  "prompt": "Change the background to a beach while keeping the person in the exact same position, scale, and pose. Maintain identical subject placement, camera angle, framing, and perspective. Only replace the environment around them",
  "go_fast": true,
  "guidance": 2.5,
  "input_image": "https://replicate.delivery/pbxt/N5ZiEfM0ljGjrYvhso7oxzsqNM8ySbn0kNuh0ZWfGRA7BFlk/replicate-prediction-gc3anvmcpnrme0cq31csqrxq18.png",
  "aspect_ratio": "match_input_image",
  "output_format": "webp",
  "output_quality": 80,
  "num_inference_steps": 30
}
```

#### Output

```json
"https://replicate.delivery/xezq/Lj4DEIcRJEKHKNM36XgPZnRoVzqOkGxSeJfBes0s1BoerksTB/output.webp"
```


### Example (https://replicate.com/p/6r9ptq0ag1rm80cqpaf81728m4)

#### Input

```json
{
  "prompt": "Convert to pencil sketch with natural graphite lines, cross-hatching, and visible paper texture",
  "go_fast": true,
  "guidance": 2.5,
  "input_image": "https://replicate.delivery/pbxt/N5ZABPLlTRBUpfUertPQzrcgEi3XpEMccOyBiHcv59FaFOKb/replicate-prediction-0dj72zjvj9rma0cq30vbp2htt8.png",
  "aspect_ratio": "match_input_image",
  "output_format": "webp",
  "output_quality": 80,
  "num_inference_steps": 40
}
```

#### Output

```json
"https://replicate.delivery/xezq/TVtOwU107JKTH1CdfTiGbQhRNaPEgAFbfgkjBdzBEbYNLJ7UA/output.webp"
```


### Example (https://replicate.com/p/dkwx23vrqxrm80cqpaf9gx37jr)

#### Input

```json
{
  "prompt": "Replace 'Choose joy' with 'Choose Dev'",
  "go_fast": true,
  "guidance": 2.5,
  "input_image": "https://replicate.delivery/pbxt/N5ZZeeLqw3DzqKDOLm7THTrmzETvPL32nRy9EOuHrv4rqXuD/choose-joy.png",
  "aspect_ratio": "match_input_image",
  "output_format": "webp",
  "output_quality": 80,
  "num_inference_steps": 30
}
```

#### Output

```json
"https://replicate.delivery/xezq/y4rWkvPLD2qzMdRjwhBbSYGNtRlEEj5VOaASAwIk5I15SyOF/output.webp"
```


### Example (https://replicate.com/p/zcd4gheby9rmc0cqpaf9mv9q2w)

#### Input

```json
{
  "prompt": "remove the car",
  "go_fast": true,
  "guidance": 2.5,
  "input_image": "https://replicate.delivery/pbxt/NFl10jqNZNgyedyM3PgoQnURxUFCIXfCoSqvee3eLRt76v5H/fofr_a_photo_of_a_car_--chaos_25_--ar_34_--exp_45_--sref_3585_4af0325a-a60a-41d8-b422-172f6562b0c1_3.png",
  "aspect_ratio": "match_input_image",
  "output_format": "webp",
  "output_quality": 80,
  "num_inference_steps": 30
}
```

#### Output

```json
"https://replicate.delivery/xezq/uxyhRblkZ166NdzeffBzecLZPv6d39AGc2pXeiMEih6mfSyOF/output.webp"
```


### Example (https://replicate.com/p/6qxmx4rn9nrme0cqpaftdhj5gc)

#### Input

```json
{
  "prompt": "change the letters to be gold",
  "go_fast": true,
  "guidance": 2.5,
  "input_image": "https://replicate.delivery/xezq/EfZkhjp1Al3SJCaej8o6fFK0QfvmRdWZmOLiDhmic1GjR6qTB/tmp93y1duqi.jpg",
  "aspect_ratio": "match_input_image",
  "output_format": "webp",
  "output_quality": 100,
  "num_inference_steps": 30
}
```

#### Output

```json
"https://replicate.delivery/xezq/KAAQgaRLY7obDppnFKf5UIJtnI54MtfvGZNLT1B50jAPMJ7UA/output.webp"
```


## Model readme

> # FLUX.1 Kontext - Text-Based Image Editing
> 
> FLUX.1 Kontext is a state-of-the-art image editing model from Black Forest Labs that allows you to edit images using text prompts. It's the best in class for text-guided image editing and offers superior results compared to other models like OpenAI's 4o/gpt-image-1.
> 
> ## Available Models
> 
> - **[FLUX.1 Kontext [dev]](https://replicate.com/black-forest-labs/flux-kontext-dev)**: Open-weight version with non-commercial license (commercial use available through Replicate)
> - **[FLUX.1 Kontext [pro]](https://replicate.com/black-forest-labs/flux-kontext-pro)**: State-of-the-art performance with high-quality outputs, great prompt following, and consistent results
> - **[FLUX.1 Kontext [max]](https://replicate.com/black-forest-labs/flux-kontext-max)**: Premium model with maximum performance and improved typography generation
> 
> ## What You Can Do
> 
> Kontext excels at:
> 
> - **Style Transfer**: Convert photos to different art styles (watercolor, oil painting, sketches)
> - **Object/Clothing Changes**: Modify hairstyles, add accessories, change colors
> - **Text Editing**: Replace text in signs, posters, and labels
> - **Background Swapping**: Change environments while preserving subjects
> - **Character Consistency**: Maintain identity across multiple edits
> 
> ## Prompting Best Practices
> 
> ### Be Specific
> 
> - Use clear, detailed language with exact colors and descriptions
> - Avoid vague terms like "make it better"
> - Name subjects directly: "the woman with short black hair" vs. "she"
> 
> ### Preserve Intentionally
> 
> - Specify what should stay the same: "while keeping the same facial features"
> - Use "maintain the original composition" to preserve layout
> - For background changes: "Change the background to a beach while keeping the person in the exact same position"
> 
> ### Text Editing Tips
> 
> - Use quotation marks: "replace 'old text' with 'new text'"
> - Stick to readable fonts
> - Match text length when possible to preserve layout
> 
> ### Style Transfer
> 
> - Be specific about artistic styles: "impressionist painting" not "artistic"
> - Reference known movements: "Renaissance" or "1960s pop art"
> - Describe key traits: "visible brushstrokes, thick paint texture"
> 
> ### Complex Edits
> 
> - Break into smaller steps for better results
> - Start simple and iterate
> - Use descriptive action verbs instead of "transform" for more control
> 
> ## Commercial Use
> 
> When using FLUX.1 Kontext Dev on Replicate, you're free to use outputs commercially in apps, marketing, or any business use.
> 
> ## Example Applications
> 
> Check out these [specialized apps](https://replicate.com/flux-kontext-apps) built with Kontext:
> 
> - [Portrait series](https://replicate.com/flux-kontext-apps/portrait-series): Generate portrait variations from a single image
> - [Change haircut](https://replicate.com/flux-kontext-apps/change-haircut): Modify hairstyles and colors
> - [Professional headshot](https://replicate.com/flux-kontext-apps/professional-headshot): Create professional portraits
> 
> ## Tips Summary
> 
> - **Be specific** with colors, styles, and descriptions
> - **Start simple** and iterate on successful edits
> - **Preserve intentionally** by stating what to keep unchanged
> - **Use quotation marks** for exact text replacements
> - **Control composition** by specifying camera angles and framing
> - **Choose verbs carefully** - "change" vs "transform" gives different results


