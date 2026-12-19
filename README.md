# AI Apprentice

Try the [English online demonstration](https://ai-apprentice-demo.onrender.com/) without installing software or supplying a personal API key. Open Workspace, select Newton’s third law, and look under Release history for View dialogue. Use Play Stefan to hear the three turns from Figure 1. To teach the apprentice yourself, open Learning space.

## Run locally

Install Python 3.12. Choose Code and Download ZIP on GitHub, extract the archive, and open a terminal in the directory containing `studio.py`. Run the following commands in that directory. Use `python3.12` if that is the name of your Python 3.12 executable.

```sh
python -m pip install -r requirements.txt
python voice.py
```

The second command downloads the KittenTTS Nano 0.8 int8 pack from the sherpa-onnx release. For live AI replies, set the environment variable `CHATANYWHERE_API_KEY` in the terminal that will launch the server. Keep credentials out of source files and Git. The default model is `gpt-4.1`. Provider charges may apply. The built-in example, the local library and voice playback work without a chat key.

```sh
python -B studio.py
```

Open [http://127.0.0.1:10000/](http://127.0.0.1:10000/) in a browser on the same computer. Keep the terminal open. Press Ctrl+C to stop the server. The server listens on all interfaces. Use it on a trusted network. A link containing 127.0.0.1 works only on the host computer.

## Host your own copy

Use your own repository with the included Render Blueprint. Enter your own `CHATANYWHERE_API_KEY` in the Render dashboard. Use a dedicated key with a spending limit at the provider. The hosted demo does not include the maintainer’s key in this repository.

## Speech and session data

The host synthesizes speech locally with KittenTTS and sherpa-onnx. The boy and girl use different speakers and delivery settings. Common clips in clips/ are pre-rendered with the same voices. Speech does not use the ChatAnywhere key.

Release history displays the three exchanges transcribed from Figure 1 separately from visitor sessions. Student lines were scripted by the authors, and the AI generated the two follow-up questions. No visitor dialogue is shipped with the app.

Workspaces use a browser cookie. Share a published task with its link. Anyone with a task link can try that task. The workspace that published the task can see its session records. SQLite is temporary on free Render instances. Use no personal information. AI interactions send task or dialogue content to ChatAnywhere. Reference searches can send topics to OpenAlex.
