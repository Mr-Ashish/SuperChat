# Icon Setup Instructions

The extension requires 4 icon files in the `public/icons/` directory:
- icon-16.png (16x16)
- icon-32.png (32x32)
- icon-48.png (48x48)
- icon-128.png (128x128)

## Quick Option 1: Use Online Generator

1. Go to https://www.favicon-generator.org/
2. Upload any image or logo
3. Download the generated icons
4. Rename them to match our naming scheme
5. Place in `public/icons/`

## Quick Option 2: Use Figma/Canva

1. Create a 128x128 canvas
2. Add a blue (#3B82F6) background
3. Add white "TF" text in the center
4. Export as PNG at different sizes (128, 48, 32, 16)
5. Save to `public/icons/`

## Quick Option 3: Use Simple Colored Squares (For Testing)

For quick testing, you can use any 4 PNG files of the correct sizes. Even solid color squares will work.

## After Adding Icons

Run the build command:
```bash
npm run build
```

The icons will be copied to the `dist/` folder automatically.
