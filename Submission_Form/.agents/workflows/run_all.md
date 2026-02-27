---
description: Run backend, frontend, and Ollama chatbot
---

1. Activate Python virtual environment (if applicable)
   ```powershell
   .\.venv\Scripts\Activate.ps1
   ```

2. Start the Flask backend
   // turbo
   ```powershell
   python d:\\PROJECT FILES\\waste management\\ecosmart\\backend\\app_lite.py
   ```

3. Start the React frontend using Vite
   // turbo
   ```powershell
   cd d:\\PROJECT FILES\\waste management\\frontend && npm run dev
   ```

4. Ensure Ollama server is running (start if not already)
   // turbo
   ```powershell
   ollama serve
   ```

5. (Optional) Open the frontend in a browser
   ```powershell
   start http://localhost:5173
   ```
