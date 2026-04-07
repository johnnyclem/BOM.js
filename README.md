# Samplit - KBsample

A DIY mechanical keyboard sampler/groovebox built on the Bela platform.

## Repository Structure

```
samplit/
├── public/          # Static site (deployed to Vercel)
│   └── index.html
├── docs/            # Project documentation
│   ├── FIRMWARE.md  # C++ firmware source & architecture
│   ├── HARDWARE.md  # Hardware design & schematics
│   ├── 3D_FILES.md  # OpenSCAD 3D-printable enclosure parts
│   └── BOM.md       # Bill of materials
├── vercel.json      # Vercel deployment config
└── package.json     # Deploy scripts
```

## Deploy

```bash
npm run deploy
```

This runs `vercel --prod` to deploy the static site in `public/`.
