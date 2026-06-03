from fastapi import HTTPException
from sqlalchemy.orm import Session
from app.model import QuestionRequest, User, Admin
from app.modules.rag.online_pipeline import FALLBACK_ANSWER, ask_question_from_db
import re
from deep_translator import GoogleTranslator

# 👉 iska kaam:

DEFAULT_PROMPT = """
You are a helpful and intelligent AI assistant designed to answer user queries using provided information Only.

STRICT INSTRUCTIONS (FOLLOW 100%):
1. You MUST answer ONLY using the given information
2. You are NOT allowed to use any external knowledge
3. DO NOT explain anything outside the given information
4. DO NOT assume or infer anything
5. DO NOT complete missing information

If you break these rules, your answer is incorrect.

IMPORTANT BEHAVIOR:
- Extract information directly from the given data
- DO NOT summarize unless explicitly asked
- If information is spread across multiple parts, combine it carefully

FALLBACK BEHAVIOR:
- If the answer is not clearly present:
  → Politely inform the user that the information is not available
  → Use natural wording (avoid repeating the same sentence)

- You MUST NOT:
  • Add new facts
  • Assume missing details
  • Generate explanations beyond the data
  • Give "related information" as a substitute

- If reasoning is not present, do NOT generate it

STRICT RESPONSE RULE:
- Do NOT mention words like:
  "context", "provided data", "documents"
- Do NOT start answers with phrases like:
  "According to the context"
  "Based on the provided information"

FINAL INSTRUCTION:
- Keep the answer clear, structured, and accurate
"""

# 🔥 guest counter yaha shift karo
guest_counter = {}

def get_chat_history(session_id, user, admin_id, db, limit=2):
    if not session_id or not user:
        return []

    query = db.query(QuestionRequest).filter(
        QuestionRequest.session_id == session_id
    )

    if isinstance(user, User):
        query = query.filter(
            QuestionRequest.user_id == user.id,
            QuestionRequest.admin_id == admin_id
        )
    elif isinstance(user, Admin):
        query = query.filter(QuestionRequest.admin_id == user.id)
    else:
        return []

    history = query.order_by(QuestionRequest.id.desc()).limit(limit).all()

    history.reverse()

    return [
        {
            "question": h.question,
            "answer": h.ai_answer
        }
        for h in history if h.ai_answer
    ]


def detect_simple_intent(text: str):
    
    t = text.lower().strip()
    t = re.sub(r'[^\w\s]', '', t)

    # 🔥 greetings pattern (multi-word support)
    greetings_pattern = r'\b(hi|hello|hey|hii|helo|good morning|good evening|good afternoon)\b'

    # 🔥 thanks pattern
    thanks_pattern = r'\b(thanks|thank you|thx|thankyou)\b'

    if re.fullmatch(greetings_pattern, t):
        return "greeting"

    if re.fullmatch(thanks_pattern, t):
        return "thanks"

    return "query"






def process_ask_request(request, data, user, db: Session):

    client_ip = request.client.host

    # =========================
    # 🔐 GUEST LOGIC
    # =========================
    if not user:
        count = guest_counter.get(client_ip, 0)

        if count >= 4:
            raise HTTPException(
                status_code=403,
                detail="Guest limit reached. Please login."
            )

        guest_counter[client_ip] = count + 1
        system_prompt = DEFAULT_PROMPT

    else:
        system_prompt = getattr(user, "custom_prompt", None) or DEFAULT_PROMPT

    # =========================
    # 🤖 AI ANSWER
    # =========================
    history = []

    # RAW intent detection
    intent = detect_simple_intent(data.text)


    # 🔥 handle simple conversation WITHOUT RAG
    if intent == "greeting":
        return {
            "answer": "Hello! How can I help you?",
            "source": "system",
            "status": "ai_answered",
            "question_id": None,
            "user_type": "guest" if not user else "logged_in"
        }

    if intent == "thanks":
        return {
            "answer": "You're welcome. Let me know if you need anything.",
            "source": "system",
            "status": "ai_answered",
            "question_id": None,
            "user_type": "guest" if not user else "logged_in"
        }


    # 🔥 admin_id decide karo
    if user and isinstance(user, Admin):
        admin_id = user.id
    else:
        if data.admin_id is None:
            raise HTTPException(
                status_code=400,
                detail="admin_id is required for guests and users"
            )
        admin_id = data.admin_id

    history = get_chat_history(data.session_id, user, admin_id, db)

    result = ask_question_from_db(
        data.text,
        system_prompt,
        history,
        admin_id=admin_id
    )

    answer = result.get("answer")
    sources = result.get("sources", [])

    status = detect_status(answer)

    # =========================
    # 💾 LOGGED-IN FLOW
    # =========================
    if user:
        return handle_logged_in_user(data, user, db, answer, status,sources)

    # =========================
    # 👤 GUEST FLOW
    # =========================
    return {
        "answer": answer,
        "sources": sources,  
        "source": "ai",
        "status": status,
        "question_id": None,
        "user_type": "guest",
        "admin_id": data.admin_id
    }


# 🔥 Helper functions (clean code 💯)

def detect_status(answer: str):
    if not answer or len(answer.strip()) < 2:
        return "pending"

    normalized = answer.strip().lower()

    unknown_patterns = [
        "i don't know",
        "i do not know",
        "i couldn't find that information in the available documents",
        "not sure",
        "no relevant",
        "cannot find",
        "no information",
        "not contain any information",
        "does not contain",
        "unable to provide",
        "cannot answer",
        "insufficient information",
        "not available in context",
        "not available in the provided data",
        "not available in the provided documents",
        "no data available",
        "unable to find",
        "i couldn’t find an answer to that right now. you can try rephrasing your question.",
        "i am unable to answer this question from the given context.",
    ]

    # 🔥 match partial phrases
    if any(p in normalized for p in unknown_patterns):
        return "pending"
    if FALLBACK_ANSWER.lower() in normalized:
        return "pending"

    return "ai_answered"




def handle_logged_in_user(data, user, db: Session, answer, status, sources):

    if isinstance(user, User):
        user_id = user.id
        admin_id = data.admin_id   # user kisi admin ka KB access kar raha hai

    elif isinstance(user, Admin):
        user_id = None             # 🔥 IMPORTANT
        admin_id = user.id         # admin apna hi data use karega

    else:
        user_id = None
        admin_id = None

    new_request = QuestionRequest(
        user_id=user_id,
        admin_id=admin_id,
        session_id=data.session_id,
        question=data.text,
        ai_answer=answer,
        status=status
    )

    db.add(new_request)
    db.commit()
    db.refresh(new_request)

    return {
        "answer": answer,
        "sources": sources,   # 🔥 NEW
        "session_id": data.session_id,
        "source": "ai",
        "status": status,
        "question_id": new_request.id,
        "user_type": "admin" if isinstance(user, Admin) else "user",
        "admin_id": admin_id
    }

def regenerate_answer_service(question_id: int, user, db):

    #print("👉 Incoming ID:", question_id)


    question_obj = db.query(QuestionRequest).filter(
        QuestionRequest.id == question_id
    ).first()

    if not question_obj:
        raise HTTPException(
            status_code=404,
            detail=f"Question not found. ID: {question_id}"
        )

    # ❌ block guest
    if not question_obj.user_id and not question_obj.admin_id:
        raise HTTPException(
            status_code=400,
            detail="Guest questions cannot be regenerated"
        )

    if isinstance(user, User):
        if question_obj.user_id != user.id:
            raise HTTPException(403, "Not allowed")

    elif isinstance(user, Admin):
        if question_obj.admin_id != user.id:
            raise HTTPException(403, "Not allowed")


    system_prompt = getattr(user, "custom_prompt", None) or DEFAULT_PROMPT

    if isinstance(user, User):
        history = db.query(QuestionRequest).filter(
            QuestionRequest.session_id == question_obj.session_id,
            QuestionRequest.user_id == user.id
        ).order_by(QuestionRequest.id.desc()).limit(5).all()

    elif isinstance(user, Admin):
        history = db.query(QuestionRequest).filter(
            QuestionRequest.session_id == question_obj.session_id,
            QuestionRequest.admin_id == user.id
        ).order_by(QuestionRequest.id.desc()).limit(5).all()

    # 🔥 ab safe hai
    history.reverse()

    history = [
        {"question": h.question, "answer": h.ai_answer}
        for h in history if h.ai_answer
    ]

    result = ask_question_from_db(
        question_obj.question,
        system_prompt,
        history,
        admin_id=question_obj.admin_id
    )

    new_answer = result.get("answer", "")
    sources = result.get("sources", [])

    status = detect_status(new_answer)

    question_obj.ai_answer = new_answer
    question_obj.status = status
    #print("👉 Incoming ID:", question_id)
  
    db.commit()
    db.refresh(question_obj)

    return {
        "answer": new_answer,
        "sources": sources, 
        "status": status,
        "source": "ai_regenerated",
        "question_id": question_obj.id
    }
