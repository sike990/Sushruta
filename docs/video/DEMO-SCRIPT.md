# Sushruta demo video: recording script

Target length: **about 2 min 40 s** (limit is 3:00).

| Part | Time | Recorded how |
|------|------|--------------|
| A. Intro + app tour | 0:00 – 0:48 | Auto-play page `/demo`. Voice-over added later from the captions |
| B. Live use case | 0:48 – 2:25 | You, live: patient on the left, doctor on the right |
| C. Closing | 2:25 – 2:40 | Auto-play page `/demo?part=close`. Voice-over added later |

Captions: `sushruta-video.srt` (timed). For YouTube, uploading `transcript.txt` with
**Subtitles › Add › Auto-sync** lines the live part up with your real timing automatically.

---

## 1. Setup (10 minutes, once)

1. **Recorder:** install **OBS Studio** (free). Add a *Display Capture* source, plus
   *Desktop Audio* and *Mic/Aux*. macOS's own recorder (⌘⇧5) does **not** record the app's
   voice, so Sarvam's replies would be silent.
2. **Start the app with voices:** in `sushruta/`, with `SARVAM_API_KEY` in `.env`:
   ```bash
   npm start
   ```
   The terminal should say `voice: Sarvam`.
3. **Chrome, two windows side by side** (same Chrome profile):
   - Left, narrow like a phone (about 430 px wide): `http://localhost:3000/patient`
   - Right, the rest of the screen: `http://localhost:3000/doctor`
   - Allow the microphone once when Chrome asks.
4. **Dry run:** do the whole of part B once. This also caches every Sarvam sentence, so the
   real take has no voice delay.
5. **Reset for the real take** (keeps the cached voices):
   ```bash
   curl -X POST http://localhost:3000/api/demo/reset
   ```
   On the patient window press **↺ New**. The doctor queue now shows only Ramesh and Priya.
6. Close notifications (Focus mode on), set system volume to about 60%, and speak about
   30 cm from the mic.

---

## 2. Part A: intro (auto-play, 48 s)

Open `http://localhost:3000/demo` in a full-screen Chrome window (⌃⌘F), start recording,
press **Space**. Stop at the green “Live example” card.

## 3. Part B: live use case (about 1 min 37 s)

Press the mic before each line, speak, and wait for Sushruta to finish speaking. These exact
lines are tested against the engine.

### Patient (left window)

| # | Sushruta says (spoken) | You say |
|---|------------------------|---------|
| – | *(tap* **हिन्दी***)* नमस्ते, मैं सुश्रुत हूँ। आपको क्या तकलीफ़ है? | **तीन हफ्ते से खांसी है।** |
| 1 | क्या आपने 3 हफ्ते कहा? | **हाँ।** |
| 2 | क्या शाम या रात को बुखार आता है? | **हाँ, शाम को बुखार आता है।** |
| 3 | क्या हाल में वज़न कम हुआ है? | **हाँ, थोड़ा कम हुआ है।** |
| 4 | क्या खांसी में खून आता है? | **नहीं।** |
| 5 | क्या आपको पहले से कोई बीमारी है…? | **शुगर है।** |
| 6 | क्या आप अभी कोई दवा ले रहे हैं? | **कोई नहीं।** |
| 7 | क्या किसी दवा से आपको एलर्जी है? | **नहीं।** |
| 8 | आपकी उम्र कितनी है? | **45 साल।** |
| 9 | क्या आपने 45 साल कहा? | **हाँ।** |
| 10 | मैंने समझा: खांसी, 3 हफ्ते से। साथ में: शाम को बुखार, वज़न कम होना। उम्र 45 साल। क्या यह सही है? | **हाँ।** |
| 11 | धन्यवाद। यह कोड डॉक्टर को दिखाइए। *(QR code appears)* | – |

If a line is misheard, Sushruta asks again; just repeat it. Don't say “ज़्यादा नहीं” to the
blood question: that correctly counts as *yes, a little* and triggers the emergency alert.
(You can show that as a separate 5-second clip if you want to show safety.)

### Doctor (right window)

1. The new patient appears in **Waiting now** within 5 seconds. Click it.
2. Pause 3 seconds on the profile: *Cough for 3 weeks*, evening fever, weight loss, denies
   blood, Diabetes, the two amber screening notes.
3. *(Optional, 6 s)* click **हिन्दी**, then **▶ सारांश सुनें**, and stop it after one sentence.
4. Click **🎙️ Dictate prescription** and say:
   > **Azithromycin 500 once daily after food for 3 days. Next, Paracetamol 650 twice daily after food for 5 days.**
5. Click **⏹ Stop**. The table fills with two rows. Click **Confirm & send to patient**.

### Back to the patient (left window)

Within 3 seconds the card **आपकी दवा की पर्ची आ गई है।** appears and is read aloud:
- Azithromycin 500, दिन में एक बार, खाने के बाद, 3 दिन तक
- Paracetamol 650, दिन में दो बार, खाने के बाद, 5 दिन तक

Let it finish speaking, then stop recording.

## 4. Part C: closing (auto-play, 15 s)

Open `http://localhost:3000/demo?part=close`, record, press **Space**.

## 5. Edit and upload

1. Put A + B + C together in order (iMovie, CapCut or Clipchamp; just cut and join).
2. Record your voice-over for A and C from the captions (lines 1–8 and the last two) and lay
   it under those parts. Keep the live part's own audio.
3. Export 1080p. Upload to YouTube as **Unlisted**. Under Subtitles, upload
   `sushruta-video.srt`, or `transcript.txt` with Auto-sync.
4. Check the final length is under 3:00.
