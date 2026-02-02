# 📸 Passport Photo Cropper

A beautiful, browser-based tool to create perfectly sized passport photos with visual guides for standard passport specifications.

## ✨ Features

- **Standard Passport Dimensions** — Creates photos sized at **35mm × 50mm** with proper guidelines
- **Visual Alignment Guides** — Interactive overlay showing:
  - 10mm top margin guide
  - 29mm head height zone
  - Center alignment line
- **Drag & Position** — Intuitive drag-to-position interface for precise photo placement
- **Zoom Control** — Adjustable zoom slider (10% – 300%) for perfect framing
- **Background Options** — Choose from preset colors or pick a custom background color
- **Background Removal** — Simple one-click background removal using edge color detection
- **Adjustable DPI** — Set output resolution from 72 to 600 DPI (default: 300 DPI)
- **JPEG Export** — Download your cropped passport photo as a high-quality JPEG
- **Responsive Design** — Works beautifully on desktop and mobile devices
- **Sample Image** — Built-in sample portrait to test the cropping workflow
=
## 📖 Usage

1. **Upload Your Photo** — Click "Upload photo" to select an image from your device
2. **Position the Image** — Drag the photo to align your head with the visual guides:
   - Match the **top of your head** with the top margin line (10mm from top)
   - Position your **chin** near the head height guide (29mm zone)
3. **Adjust Zoom** — Use the zoom slider to scale the image as needed
4. **Choose Background** — Select a preset color or use the color picker
5. **Optional: Remove Background** — Toggle "Remove background" for automatic background removal
6. **Download** — Click "Download JPEG" to save your passport photo

### Control Buttons

| Button | Action |
|--------|--------|
| **Center X** | Horizontally centers the image |
| **Reset** | Resets zoom and position to defaults |
| **Remove Image** | Clears the current image |
| **Download JPEG** | Exports the final passport photo |

## 📐 Passport Photo Specifications

The tool follows standard passport photo requirements:

| Specification | Value |
|---------------|-------|
| Width | 35mm |
| Height | 50mm |
| Top Margin | 10mm |
| Head Height | 29mm |
| Default DPI | 300 |

## 🛠️ Tech Stack

- **HTML5** — Semantic markup structure
- **CSS3** — Modern styling with CSS Grid, Flexbox, and custom properties
- **Vanilla JavaScript** — No frameworks, just pure JS with Canvas API

## 📁 Project Structure

```
passport-size-photo-maker/
├── index.html      # Main HTML structure
├── styles.css      # Styling and responsive design
├── app.js          # Application logic and canvas rendering
└── README.md       # Documentation
```

## 🎨 Customization

### Changing Dimensions
Edit the `DEFAULTS` object in `app.js` to adjust passport photo dimensions:

```javascript
const DEFAULTS = {
  widthMm: 35,    // Photo width in mm
  heightMm: 50,   // Photo height in mm
  topMm: 10,      // Top margin in mm
  headMm: 29,     // Head height zone in mm
};
```

### Adding Background Presets
Add new color swatches in `index.html`:

```html
<button type="button" data-color="#YOUR_COLOR" aria-label="Description"></button>
```

## 🌐 Browser Support

Works in all modern browsers that support the Canvas API:
- Chrome / Edge
- Firefox
- Safari
- Opera

## 📝 License

This project is open source and available under the [MIT License](LICENSE).

## 🤝 Contributing

Contributions are welcome! Feel free to:
- Report bugs
- Suggest new features
- Submit pull requests

---

<p align="center">
  Made with ❤️ for hassle-free passport photos
</p>
