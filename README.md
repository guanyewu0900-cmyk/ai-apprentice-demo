# AI Apprentice

English physics teaching demo for editorial review. Deploy as a free Render web service with the included Blueprint. Set CHATANYWHERE_API_KEY in Render only. Use a separate prepaid key with a provider-enforced limit. The model defaults to gpt-4.1.

Use Python 3.12. Run `python -m pip install -r requirements.txt`, then `python voice.py` to download the KittenTTS Nano 0.8 int8 pack from the sherpa-onnx release. Start with `python -B studio.py`. The default local port is 10000.

The host synthesizes speech locally with KittenTTS and sherpa-onnx. The boy and girl use different speakers and delivery settings. Common clips in clips/ are pre-rendered with the same voices. Speech does not use the ChatAnywhere key.

Release history displays the three exchanges transcribed from Figure 1 separately from visitor sessions. Student lines were scripted by the authors, and the AI generated the two follow-up questions. No visitor dialogue is shipped with the app.

Workspaces use a browser cookie. Share a published task with its link. Anyone with a task link can try that task. The workspace that published the task can see its session records. SQLite is temporary on free Render instances. Use no personal information. AI interactions send task or dialogue content to ChatAnywhere. Reference searches can send topics to OpenAlex.
