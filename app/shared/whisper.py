import whisper

model = whisper.load_model("medium")


def transcribe(path: str) -> str:
    try:
        result = model.transcribe(
            path,
            task="translate",
            language="hi",
            initial_prompt="This is Hinglish or Hindi spoken by Indian speakers."
        )

        return result["text"]

    except Exception as e:
        print(f"Error transcribing: {e}")
        return ""