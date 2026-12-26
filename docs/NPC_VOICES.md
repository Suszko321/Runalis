# NPC dialogue audio

Runalis ships English MP3 performances generated with [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0) using [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx). The neural model and voice weights stay on the recording machine. Pages serves a clip only when its line is spoken.

## Casting and playback

- `src/voiceCast.js` assigns character names and aliases to voice blends, delivery rates and occasional reflections. It strips stage directions and assigns different speakers within a caption. The key uses the exact spoken parts and their profiles. It is independent of save slots, quest progress and temporary conversation IDs.
- `src/dialogueVoice.js` owns the current playback. Replacing a line cancels its download, decoded audio or local utterance. Automatic progression waits for speech. Manual input can still skip or answer. Settings stores dialogue volume per device.
- Unrecorded text, including free chat and changing quest information, uses only an installed English speech voice marked local by the browser. No match leaves captions available. Dynamic text is never sent to a TTS service. Changing lines can sound different from the Kokoro cast.
- Narration, player answers and scenery have no voice. Procedural adventurers get a stable greeting profile based on their identity. The network host leaves guest conversations to the guest device.

## Recording new lines

Run from the project root. Use Python 3.12 in a separate environment. Install `kokoro-onnx==0.7.0 soundfile==0.13.1 imageio-ffmpeg`. Put `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the [v1.0 model release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) in `tmp/kokoro/`. The renderer verifies both file hashes.

1. Add new named speakers and pronunciation rules. For conditional dialogue add representative story states to `tools/npc-voice-script.mjs`.
2. Run `node tools/prepare-npc-voices.mjs --write` to regenerate the game index and the recording sheet under `tmp/`.
3. Run `python tools/render-npc-voices.py tmp/voice-script.json`. Existing files are skipped. To redo a performance or change pronunciation, move its existing MP3 aside first. A large batch can be split with zero-based `--shard` and a common `--count`. Fixed-duration ritual captions use pitch-preserving time adjustment.
4. Review the performances. Retire obsolete MP3s after checking the index. Run `node tools/verify-npc-voices.mjs`, the engineering checks and the Pages build. Include the updated index and the matching clips in the same commit.
5. With a local game server, run `node tools/verify-npc-voices-browser.cjs` with the same Playwright environment as the existing browser suites. The first argument can override the site URL and the second can assert a release ID. The test observes decoded audio on the game mixer, checks the first reply and confirms that the menu does not download the voice library.
