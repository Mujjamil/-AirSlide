# AirSlide

Present a PDF or PowerPoint deck with four hand gestures and a webcam. Open your palm to move forward, close your fist to go back, or jump straight to the first or last slide.

[Quick start](#quick-start) · [Controls](#controls) · [PowerPoint setup](#powerpoint-setup) · [Troubleshooting](#troubleshooting) · [Development](#development)

![AirSlide in dark mode with the Try demo and Get started buttons](docs/images/airslide.webp)

## Quick start

Use Node.js 22 or newer, npm, and a modern browser. Run these commands from the project root.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) or the address Vite prints in the terminal. The five-slide sample deck and PDFs work without the Python server. The browser needs an internet connection to load MediaPipe and PDF.js.

1. Select **Try demo** to open the sample deck. Allow camera access when prompted.
2. Hold one hand in the frame. Show an open palm for about half a second, then make a fist to return to the first slide.
3. Press **Esc** to leave the viewer. In **Playground**, choose **Upload slides** or drop a PDF onto the preview, then select **Present**. For a `.pptx` file, start the [converter](#powerpoint-setup) first.

You can also use the keyboard or slide thumbnails with the camera off. The sun and moon buttons switch between dark and light mode. AirSlide starts in dark mode and remembers your choice in the browser.

![Light-mode Playground with the camera off, sample deck, and upload and presentation controls](docs/images/playground.webp)

## Controls

![Gesture guide showing an open palm, closed fist, raised index finger, and extended thumb and pinky](docs/images/gestures.webp)

| Action | Hand gesture | Keyboard |
| --- | --- | --- |
| Next slide | Open palm | →, ↓ or Space |
| Previous slide | Closed fist | ← or ↑ |
| First slide | Raise only your index finger | Home |
| Last slide | Extend your thumb and pinky, curl the other fingers | End |
| Toggle fullscreen | — | F |
| Exit the viewer | — | Esc |

**To repeat a gesture**, lower your hand out of view for about half a second, then bring it back. Holding the same pose advances only once. You can switch directly to a different pose.

The camera panel highlights the detected gesture. Collapse **Gesture guide** to hide the instructions, or use the chevron over the video to minimize the panel. Tracking continues while minimized. Use the camera button to stop it.

![Presentation viewer on slide two with the camera panel, gesture guide, and thumbnail strip](docs/images/viewer.webp)

*The viewer screenshot uses a simulated camera preview.*

## PowerPoint setup

AirSlide converts `.pptx` files to static PDFs before display. Animations, embedded playback, and transitions do not carry over. To skip the converter, export a PDF from PowerPoint and open it directly.

For direct uploads, use Python 3.10 or newer. Keep Vite running and open a second terminal in the project root.

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install Flask flask-cors python-pptx Pillow
python server_convert.py
```

On Windows PowerShell, use `py -3 -m venv .venv` and `.venv\Scripts\Activate.ps1` for the first two commands.

Visit [the converter health endpoint](http://localhost:5001/api/health) and check that `status` is `ok`. Vite forwards `/api` requests to port 5001. The converter tries Keynote on macOS, then LibreOffice, then a basic Python renderer. If layout or fonts matter, compare the converted slides with the original before presenting.

### What stays on your device

- **Camera** — MediaPipe processes frames in the browser. AirSlide does not send video to the conversion server. Leaving the viewer can keep the camera active in Playground. Select **Stop camera** when finished.
- **PDF** — PDF.js reads the selected file in the browser.
- **PowerPoint** — The browser sends the deck to the conversion service. The service uses a temporary directory and returns a PDF. A hosted converter receives the file on its own machine.

The included Flask server binds to all network interfaces and allows requests from any origin. Use it on a trusted development machine. It has no authentication and should not be exposed directly to the public internet.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Camera does not start | Open the app on localhost or HTTPS, allow camera access, and close other apps using the webcam. |
| A fist does not move back | Start on slide 2 or later. Keep your wrist and knuckles in view, curl all four fingers, and rest your thumb against them. Hold steady until the guide highlights **Closed fist**. |
| The same command works only once | When **Lower hand to repeat** appears, move your hand out of the frame briefly before repeating the pose. |
| PDF or hand tracking fails to load | Check that the browser can reach cdnjs and jsDelivr, then reload the page. |
| PowerPoint upload fails | Check the health endpoint and the converter terminal. For a quick fallback, export the deck as a PDF. |

## Development

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the React app with Vite |
| `npm run server` | Start the optional converter using the active Python environment |
| `node --test tests/gestureEngine.test.js` | Run the gesture regression tests without a webcam |
| `npm run build` | Build the frontend into `dist/` |
| `npm run preview` | Preview the built frontend locally |

The frontend uses React, Tailwind CSS, and Lucide icons. The [pose classifier](src/services/handPose.js) measures finger positions relative to the palm. The [gesture engine](src/services/gestureEngine.js) checks recent frames before issuing a command. The [tests](tests/gestureEngine.test.js) use synthetic hand landmarks to cover rotation, uncertain readings, and repeated commands. Test with a real webcam under presentation lighting before a talk.

The [PDF renderer](src/services/pdfRenderer.js) draws each page on a canvas. The [PowerPoint client](src/services/pptxConverter.js) connects to the [Python converter](server_convert.py). A frontend build alone does not include that service.

## Why I built AirSlide

I started AirSlide on September 24 after Vishal Sir assigned our class a presentation to help us build confidence speaking in front of a crowd. I noticed that every time someone turned back to the laptop to change slides, they lost eye contact with the audience. I wanted to see whether a simple hand gesture could keep the presentation moving.

## Ideas for future versions

- Focus on a region of a slide with a gesture.
- Zoom in and out using hand movements.
