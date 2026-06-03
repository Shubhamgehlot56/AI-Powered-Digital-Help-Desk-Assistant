import json
import re
from concurrent.futures import ThreadPoolExecutor, TimeoutError
from langchain_ollama import OllamaLLM

# =========================
# 🔥 LLM CONFIG
# =========================
llm = OllamaLLM(
    model="gemma:7b",
    num_ctx=2048,
    temperature=0.1
)

# =========================
# 🔥 FALLBACK DICTIONARY
# =========================
BAD_WORDS = {
    "stupid": "abuse",
    "dumb": "abuse",
    "useless": "abuse",
    "chutiya": "abuse",
    "ghatiya": "abuse",
    "fuck": "profanity",
    "shit": "profanity",
    "bastard": "abuse",
    "nonsense": "toxic",
    "what the hell": "toxic",
}

# =========================
# 🔥 CLEAN TEXT
# =========================
def clean_text(text: str):
    text = text.replace("\r", " ").replace("\n", " ")
    return text.strip()

# =========================
# 🔥 SAFE LLM CALL (TIMEOUT)
# =========================
def safe_llm_call(prompt: str, timeout: int = 10):
    with ThreadPoolExecutor() as executor:
        future = executor.submit(llm.invoke, prompt)
        try:
            return future.result(timeout=timeout)
        except TimeoutError:
            raise Exception("LLM Timeout")

# =========================
# 🔥 ANALYZE TEXT
# =========================
def analyze_text(text: str):
    try:
        # =========================
        # STEP 1: CLEAN INPUT
        # =========================
        text = clean_text(text)

        if not text:
            return []

        # =========================
        # STEP 2: LIMIT LENGTH
        # =========================
        MAX_LENGTH = 3000
        if len(text) > MAX_LENGTH:
            text = text[:MAX_LENGTH]

        # =========================
        # STEP 3: PROMPT
        # =========================
        prompt = f"""
You are a strict content moderator.

Identify harmful words or phrases from:
- abusive language
- personal attacks
- hate speech (religion, caste, group)
- profanity / slang
- toxic or disrespectful tone

IMPORTANT:
- Return ONLY valid JSON array
- No explanation
- No extra text
- If none found return []

Format:
[
  {{"word": "stupid", "type": "abuse"}}
]

Text:
{text}
"""

        # =========================
        # STEP 4: SAFE LLM CALL
        # =========================
        response = safe_llm_call(prompt)

        content = response.content if hasattr(response, "content") else str(response)

        # =========================
        # STEP 5: CLEAN RESPONSE
        # =========================
        content = content.strip()
        content = content.replace("```json", "").replace("```", "")

        # =========================
        # STEP 6: EXTRACT JSON
        # =========================
        match = re.search(r"\[.*\]", content, re.DOTALL)
        if not match:
            raise ValueError("No JSON found")

        result = json.loads(match.group())

        # =========================
        # STEP 7: VALIDATE OUTPUT
        # =========================
        if not isinstance(result, list):
            return []

        clean_result = []
        for item in result:
            if isinstance(item, dict) and "word" in item and "type" in item:
                clean_result.append(item)

        # =========================
        # STEP 8: REMOVE DUPLICATES
        # =========================
        seen = set()
        final = []

        for item in clean_result:
            word = item["word"].lower()
            if word not in seen:
                seen.add(word)
                final.append({
                    "word": word,
                    "type": item["type"]
                })

        return final

    except Exception as e:
        print("❌ Error:", str(e))

        # =========================
        # STEP 9: FALLBACK (RULE-BASED)
        # =========================
        found = []
        lower_text = text.lower()

        for word, category in BAD_WORDS.items():

            if " " in word:
                # phrase match
                if word in lower_text:
                    found.append({
                        "word": word,
                        "type": category
                    })
            else:
                if re.search(rf"\b{re.escape(word)}\b", lower_text):
                    found.append({
                        "word": word,
                        "type": category
                    })

        return found


# =========================
# 🔥 REFINE TEXT
# =========================


def refine_text(text: str):
    if not text or not text.strip():
        return text

    prompt = f"""
You are a strict text cleaner.

Your job:
- Replace ALL harmful or negative words or phrases (including mild ones) from these categories:
  - abusive words
  - personal attacks
  - hate speech (religion, caste, group)
  - profanity / slang
  - toxic or harsh tone
  - disrespectful language
  - threats or harassment

- DO NOT rewrite the full sentence
- DO NOT change sentence structure
- DO NOT add new words
- DO NOT remove normal words
- DO NOT skip mild or borderline words
- Replace words like:
  - nonsense → not appropriate
  - useless → not effective
  - fool → inexperienced
  - shut up → please be quiet
  
IMPORTANT:
- If no harmful words → return EXACT SAME text
- If text is already safe → return EXACT SAME text
- If harmful words exist → replace ONLY those words with neutral alternatives in SAME language
- Maintain SAME language as input (Hindi stays Hindi, English stays English)
- DO NOT translate language
- If text is Hinglish → keep Hinglish

Examples:
"you are stupid" → "you are not correct"
"this is dumb" → "this is not appropriate"
"tu chutiya hai" → "tu galat hai"
"tu chutiya hai aur tera kaam ghatiya hai" → "tu galat hai aur tera kaam theek nahi hai"

STRICT:
- Output must be very similar to input
- No explanation
- No extra text

Text:
{text}
"""

    try:
        response = llm.invoke(prompt)
        result = response.content if hasattr(response, "content") else str(response)

        # =========================
        # 🔥 SAFETY CHECK 1: empty output
        # =========================
        if not result or not result.strip():
            return text

        result = result.strip()

        # =========================
        # 🔥 SAFETY CHECK 2: refusal detect
        # =========================
        refusal_keywords = ["cannot", "sorry", "not able", "can't", "refuse"]
        if any(word in result.lower() for word in refusal_keywords):
            return text

        # =========================
        # 🔥 SAFETY CHECK 3: length change check
        # =========================
        if abs(len(result) - len(text)) > len(text) * 0.4:
            return text

        # =========================
        # 🔥 SAFETY CHECK 4: sentence count change
        # =========================
        input_sentences = len(re.split(r'[.!?]', text))
        output_sentences = len(re.split(r'[.!?]', result))

        if abs(input_sentences - output_sentences) > 1:
            return text

        # =========================
        # 🔥 SAFETY CHECK 5: too much new words
        # =========================
        input_words = set(text.lower().split())
        output_words = set(result.lower().split())

        new_words = output_words - input_words

        if len(new_words) > len(input_words) * 0.3:
            return text

        return result

    except Exception as e:
        print("❌ Ollama error:", str(e))
        return text   # ⚠️ fallback original