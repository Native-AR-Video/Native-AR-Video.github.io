window.NAR_DEMO = {
  "title": "Native Autoregressive Few-step Video Diffusion Model",
  "shortName": "NAR",
  "authorRoles": [
    {
      "name": "Weiyang Jin",
      "marker": "†",
      "label": "Project leader"
    },
    {
      "name": "Xihui Liu",
      "marker": "*",
      "label": "Corresponding author"
    }
  ],
  "effects": {
    "ambient": false,
    "reveals": true,
    "autoplayOrbit": true
  },
  "paperUrl": "https://arxiv.org/abs/2612.04334",
  "codeUrl": "https://github.com/CIntellifusion/Native-AR-Video",
  "orbit": {
    "fps": 12,
    "referencePeriodFrames": 121,
    "rows": [
      {
        "id": "interpolation",
        "frames": 121,
        "media": [
          {
            "id": "interpolation-gt",
            "src": "assets/orbit/interpolation-gt.mp4",
            "poster": "assets/orbit/interpolation-gt.png"
          },
          {
            "id": "interpolation-ntf",
            "src": "assets/orbit/interpolation-ntf.mp4",
            "poster": "assets/orbit/interpolation-ntf.png"
          },
          {
            "id": "interpolation-bidi",
            "src": "assets/orbit/interpolation-bidi.mp4",
            "poster": "assets/orbit/interpolation-bidi.png"
          }
        ]
      },
      {
        "id": "extrapolation",
        "frames": 484,
        "media": [
          {
            "id": "extrapolation-gt",
            "src": "assets/orbit/extrapolation-gt.mp4",
            "poster": "assets/orbit/extrapolation-gt.png"
          },
          {
            "id": "extrapolation-ntf",
            "src": "assets/orbit/extrapolation-ntf.mp4",
            "poster": "assets/orbit/extrapolation-ntf.png"
          },
          {
            "id": "extrapolation-bidi",
            "src": "assets/orbit/extrapolation-bidi.mp4",
            "poster": "assets/orbit/extrapolation-bidi.png"
          }
        ]
      }
    ],
    "caption": "Interpolation above; extrapolation below. Each view plays from its own source clip. Each row loops independently, with its three views synchronized. Angles follow the GT camera trajectory.",
    "hypothesis": "We hypothesize that autoregressive training better captures the causal structure of video by predicting each frame from its past. Learning these reusable transitions may explain the stronger generalization to unseen starts and longer rollouts in this scene.",
    "takeaway": "Conclusion: the AR model preserves scene structure over longer rollouts, showing the benefit of autoregressive training."
  },
  "generation": {
    "title": "NAR Video Gallery"
  },
  "method": {
    "taskFigure": "assets/images/autoregressive-training-task.svg",
    "scalingFigure": "assets/images/model-size-scaling.png",
    "figure": "assets/images/method-overview.png",
    "intro": "First, we pretrain the model to generate the next video block from earlier blocks. We use ground-truth history during pretraining. Two designs support this training: Decoupled Muon and an independent KV-cache writer. We then use Causal Score Distillation to generate each block in fewer sampling steps."
  },
  "results": [
    {
      "value": "84.70",
      "label": "VBench Total",
      "note": "NAR-2B · multistep"
    },
    {
      "value": "44.07",
      "label": "Frames per second",
      "note": "NAR-0.6B · 4-step · H200"
    },
    {
      "value": "0.04 s",
      "label": "Latency",
      "note": "NAR-0.6B · 4-step · H200"
    }
  ],
  "conclusion": {
    "takeaways": [
      "In the Orbit study, autoregressive training generalizes better to unseen starts and longer rollouts than bidirectional training.",
      "Decoupled Muon and an independent KV-cache writer improve autoregressive pretraining, while Causal Score Distillation builds native few-step autoregressive video diffusion models.",
      "Autoregressive video training from scratch matches or outperforms representative multi-stage pipelines based on bidirectional pretraining, with a simplified two-stage pipeline."
    ],
    "future": "We aim to explore scalable, single-stage training for autoregressive few-step video generation."
  }
};
