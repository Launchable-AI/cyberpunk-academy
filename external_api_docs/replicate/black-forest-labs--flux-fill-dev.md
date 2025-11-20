## Basic model info

Model name: black-forest-labs/flux-fill-dev
Model description: Open-weight inpainting model for editing and extending images. Guidance-distilled from FLUX.1 Fill [pro].


## Model inputs

- prompt (required): Prompt for generated image (string)
- image (required): The image to inpaint. Can contain alpha mask. If the image width or height are not multiples of 32, they will be scaled to the closest multiple of 32. If the image dimensions don't fit within 1440x1440, it will be scaled down to fit. (string)
- mask (optional): A black-and-white image that describes the part of the image to inpaint. Black areas will be preserved while white areas will be inpainted. (string)
- num_outputs (optional): Number of outputs to generate (integer)
- num_inference_steps (optional): Number of denoising steps. Recommended range is 28-50, and lower number of steps produce lower quality outputs, faster. (integer)
- guidance (optional): Guidance for generated image (number)
- seed (optional): Random seed. Set for reproducible generation (integer)
- megapixels (optional): Approximate number of megapixels for generated image. Use match_input to match the size of the input (with an upper limit of 1440x1440 pixels) (string)
- output_format (optional): Format of the output images (string)
- output_quality (optional): Quality when saving the output images, from 0 to 100. 100 is best quality, 0 is lowest quality. Not relevant for .png outputs (integer)
- lora_weights (optional): Load LoRA weights. Supports Replicate models in the format <owner>/<username> or <owner>/<username>/<version>, HuggingFace URLs in the format huggingface.co/<owner>/<model-name>, CivitAI URLs in the format civitai.com/models/<id>[/<model-name>], or arbitrary .safetensors URLs from the Internet. For example, 'fofr/flux-pixar-cars' (string)
- lora_scale (optional): Determines how strongly the main LoRA should be applied. Sane results between 0 and 1 for base inference. For go_fast we apply a 1.5x multiplier to this value; we've generally seen good performance when scaling the base value by that amount. You may still need to experiment to find the best value for your particular lora. (number)
- disable_safety_checker (optional): Disable safety checker for generated images. (boolean)


## Model output schema

{
  "type": "array",
  "items": {
    "type": "string",
    "format": "uri"
  },
  "title": "Output"
}

If the input or output schema includes a format of URI, it is referring to a file.


## Example inputs and outputs

Use these example outputs to better understand the types of inputs the model accepts, and the types of outputs the model returns:

### Example (https://replicate.com/p/nbhx3kj26srm80ck9rwbscz1q0)

#### Input

```json
{
  "mask": "https://replicate.delivery/pbxt/M0hxLu8a1YBcybWuumSsfoEec8ooer6JZ2fR28vuM1U0CN9m/74b40bb1-364a-461a-bec5-200a38c7bc87.png",
  "image": "https://replicate.delivery/pbxt/M0hxMJeO7wFCMr7QYNZsjRxzHhz6ntlLllMteRQNsRD7f3Nf/flux-fill-dev.webp",
  "prompt": "a spaceship",
  "guidance": 30,
  "num_outputs": 1,
  "output_format": "webp",
  "output_quality": 80,
  "num_inference_steps": 28
}
```

#### Output

```json
[
  "https://replicate.delivery/xezq/XAOCdYKsGYZ9FNTeeEQPbl8DM9eoDf050jLfSAZMuWVYJdZeE/out-0.webp"
]
```


### Example (https://replicate.com/p/yrjwqgzhahrma0ckcj6v487pjm)

#### Input

```json
{
  "mask": "https://replicate.delivery/pbxt/M2FNClMAvaaRYCtWf3VP3Ikiv9U2jGemLQUiU8Hq3EHrk7Mn/denim-mask.png",
  "image": "https://replicate.delivery/pbxt/M2FNCc6Z6QPv8ERLIcPubmmxAFp9HnpsWi0CtK9o3ZDzchgb/Screenshot%202024-11-25%20at%201.10.30%E2%80%AFPM.png",
  "prompt": "a man in a blue jacket",
  "guidance": 20,
  "megapixels": "1",
  "num_outputs": 1,
  "output_format": "webp",
  "output_quality": 80,
  "num_inference_steps": 28
}
```

#### Output

```json
[
  "https://replicate.delivery/xezq/mNIbjV759OLdKpj07yHMKVmuvdKCOybWDYtbWZYaowsAyJ9E/out-0.webp"
]
```


### Example (https://replicate.com/p/ss1tr5655nrma0cmzcvsaeqgz0)

#### Input

```json
{
  "mask": "https://huggingface.co/datasets/diffusers/diffusers-images-docs/resolve/main/cup_mask.png",
  "image": "https://huggingface.co/datasets/diffusers/diffusers-images-docs/resolve/main/cup.png",
  "prompt": "a white paper cup",
  "guidance": 30,
  "lora_scale": 1,
  "megapixels": "1",
  "num_outputs": 1,
  "output_format": "webp",
  "output_quality": 80,
  "num_inference_steps": 50
}
```

#### Output

```json
[
  "https://replicate.delivery/xezq/Jyo4VrEzxU4cPtmN1KL5h6g6OLujthgd1Do3C82euO0PaUHKA/out-0.webp"
]
```


## Model readme

> # FLUX.1 Fill [dev]
> 
> FLUX.1 Fill [dev] brings professional-quality inpainting to open development. Paint over any part of an image, describe what you want to see instead, and get natural results that respect the original context. 
> 
> This is the same technology that powers [flux-fill-pro](https://replicate.com/black-forest-labs/flux-fill-pro) optimized for developers building creative tools. 
> 
> # License
> If you generate images on Replicate with FLUX.1 models and their fine-tunes, then you can use the images commercially.
> 
> If you download the weights off Replicate and generate images on your own computer, you can't use the images commercially.


