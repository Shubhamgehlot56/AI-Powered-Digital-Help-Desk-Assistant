# from langchain_ollama import OllamaEmbeddings, OllamaLLM
# from app.database import SessionLocal, get_collection
# from app.model import Document
# from app.modules.session.models import Session as SessionModel
# import re
# from typing import Dict, List, Optional, Tuple


# # =========================
# # 🔥 MODELS LOAD
# # =========================
# embedding = OllamaEmbeddings(model="mxbai-embed-large")
# llm = OllamaLLM(model="gemma:7b", temperature=0.0, timeout=20)
# FALLBACK_ANSWER = "I couldn't find that information in the available documents."



# def clean_text(text: str) -> str:
#     text = (text or "").lower().strip()
#     text = re.sub(r"\s+", " ", text)
#     text = re.sub(r"[^\w\s\u0900-\u097F]", "", text)
#     return text

# def rerank_results(query: str, results, top_k=5):
#     q = query.lower()

#     def score(item):
#         doc, dist, _ = item
#         doc_lower = doc.lower()

#         keyword_score = sum(1 for w in q.split() if w in doc_lower)
#         return (-keyword_score, dist)

#     results.sort(key=score)
#     return results[:top_k]

# # current query ko clean karta hai
# # last 2 previous questions ko add karta hai
# # ek context-aware search query banata hai
# def build_search_query(query: str, history: List[Dict[str, str]]) -> str:
#     q = clean_text(query)

#     prev = [
#         clean_text(h.get("question", ""))
#         for h in history[-2:]
#         if h.get("question") and len(h.get("question").strip()) >= 3
#     ]

#     if not prev:
#         return q

#     # single-line, no newlines → better embedding
#     return f"{q} {' '.join(prev)}"


# def detect_answer_type(query: str) -> str:
#     q = query.lower()

#     if any(word in q for word in ["in detail", "detailed", "explain", "elaborate"]):
#         return "detailed"

#     if any(word in q for word in ["short", "brief", "in short", "summary"]):
#         return "short"

#     return "normal"


# def dynamic_dedupe_filter(docs, dists, metas):
#     seen = set()
#     out = []

#     if not dists:
#         return out

#     base = min(dists)
#     threshold = min(base + max(0.25, base * 0.3), 1.5)   # 🔥 adaptive

#     for doc, dist, meta in zip(docs, dists, metas):
#         meta = meta or {}

#         if not doc or len(doc.strip()) < 20:
#             continue

#         if dist is None or dist > threshold:
#             continue

#         key = meta.get("hash") or clean_text(doc)[:200]
#         if key in seen:
#             continue

#         seen.add(key)
#         out.append((doc.strip(), dist, meta))

#     out.sort(key=lambda x: x[1])
#     return out


# def select_top_results(
#     results: List[Tuple[str, float, Dict]],
#     limit: int = 5
# ) -> List[Tuple[str, float, Dict]]:
#     return results[:limit]


# def get_active_document_source_ids(admin_id: int, metadatas: List[Dict]) -> set[str]:
#     document_ids = set()

#     for metadata in metadatas:
#         if metadata.get("source") != "document":
#             continue

#         source_id = metadata.get("source_id")
#         if source_id is None:
#             continue

#         try:
#             document_ids.add(int(source_id))
#         except (TypeError, ValueError):
#             continue

#     if not document_ids:
#         return set()

#     db = SessionLocal()
#     try:
#         rows = db.query(Document.id).filter(
#             Document.admin_id == admin_id,
#             Document.id.in_(document_ids),
#             Document.is_enabled == True
#         ).all()
#         return {str(row.id) for row in rows}
#     finally:
#         db.close()


# def filter_active_results_batch(results, admin_id):
#     db = SessionLocal()
#     try:
#         doc_ids, manual_ids = set(), set()

#         for _, _, m in results:
#             if m.get("source") == "document":
#                 try:
#                     doc_ids.add(int(m.get("source_id")))
#                 except:
#                     pass
#             elif m.get("source") == "manual":
#                 manual_ids.add(m.get("source_id"))

#         valid_docs = {
#             str(r.id) for r in db.query(Document.id).filter(
#                 Document.admin_id == admin_id,
#                 Document.id.in_(doc_ids),
#                 Document.is_enabled == True
#             )
#         }

#         valid_manual = {
#             r.id for r in db.query(SessionModel.id).filter(
#                 SessionModel.admin_id == admin_id,
#                 SessionModel.id.in_(manual_ids),
#                 SessionModel.is_enabled == True
#             )
#         }

#         filtered = []
#         for doc, dist, m in results:
#             sid = str(m.get("source_id"))

#             if m.get("source") == "document" and sid not in valid_docs:
#                 continue
#             if m.get("source") == "manual" and m.get("source_id") not in valid_manual:
#                 continue

#             filtered.append((doc, dist, m))

#         return filtered
    
#     finally:
#         db.close()


# def format_source_label(index: int, metadata: Dict, distance: Optional[float]) -> str:
#     parts = [f"Source {index}"]

#     if metadata.get("file_name"):
#         parts.append(f"file={metadata['file_name']}")
#     elif metadata.get("source"):
#         parts.append(f"source={metadata['source']}")

#     if metadata.get("page") is not None:
#         parts.append(f"page={metadata['page']}")

#     if metadata.get("chunk_index") is not None:
#         parts.append(f"chunk={metadata['chunk_index']}")

#     if distance is not None:
#         parts.append(f"distance={distance:.3f}")

#     return " | ".join(parts)


# def build_context(results, max_tokens=1200):
#     parts = []
#     tokens = 0

#     for i, (doc, dist, meta) in enumerate(results, 1):
#         approx = len(doc.split()) * 1.3

#         if tokens + approx > max_tokens:
#             break

#         label = format_source_label(i, meta, dist)
#         parts.append(f"[{label}]\n{doc}")
#         tokens += approx

#     return "\n\n".join(parts)


# def normalize_answer(answer: str) -> str:
#     if not answer:
#         return FALLBACK_ANSWER

#     normalized = answer.strip()
#     lowered = normalized.lower()

#     unsupported_patterns = [
#         "i don't know",
#         "i do not know",
#         "not enough information",
#         "insufficient information",
#         "not available in the context",
#         "cannot answer from the provided",
#         "unable to answer from the provided",
#         "context is insufficient",
#         "information is not provided",
#     ]

#     if any(pattern in lowered for pattern in unsupported_patterns):
#         return FALLBACK_ANSWER

#     return normalized


# def build_prompt(query: str, context: str, system_prompt: str, history: List[Dict[str, str]]) -> str:
#     history_text = ""

#     for h in history[-2:]:   # limit to 2
#         q = h.get("question", "").strip()
#         if q and len(q) >= 3:
#             history_text += f"User: {q}\n"

#     answer_type = detect_answer_type(query)

#     if answer_type == "detailed":
#         answer_instruction = """
# - Provide a very detailed explanation
# - Include all relevant information supported by the context

# """
#     elif answer_type == "short":
#         answer_instruction = """
# - Provide a short and precise answer
# - Maximum 2-3 lines
# """
#     else:
#         answer_instruction = """
# - Provide a complete and well-structured answer
# - Include all important information supported by the context

# """

#     return f"""
# {system_prompt}

# -----------------------------------
# -----------------------------------
# CRITICAL INSTRUCTION:
# - You MUST follow the system prompt rules strictly
# - Do NOT override or ignore them
# - Your answer will be considered WRONG if you add any information not present in the context

# - If the answer is not clearly found in the given information:
#   → Politely inform the user that the information is not available
#   → Do NOT mention "context", "documents", or "provided data"
# - Do NOT start your answer with phrases like:
#   "According to the context"
#   "Based on the provided information"
#   "From the given data"


# -----------------------------------
# Conversation History:
# {history_text}

# -----------------------------------
# Context:
# {context}

# -----------------------------------
# User Question:
# {query}

# -----------------------------------
# Answer Style:
# {answer_instruction}

# FINAL:
# - Be clear, structured, and accurate
# """


# def extract_sources(results):
#     sources = {}

#     for _, _, meta in results:
#         source_id = meta.get("source_id")
#         file_name = meta.get("file_name")
#         page = meta.get("page")
#         source_type = meta.get("source")

#         if source_id:
#             if source_id not in sources:
#                 sources[source_id] = {
#                     "source_id": source_id,
#                     "file_name": file_name,
#                     "pages": set(),
#                     "is_downloadable": True if source_type == "document" else False
#                 }

#             if page is not None:
#                 sources[source_id]["pages"].add(int(page))

#     return [
#         {
#             "source_id": src["source_id"],
#             "file_name": src["file_name"],
#             "pages": sorted(list(src["pages"])),  # 🔥 sorted for clean output
#             "is_downloadable": src["is_downloadable"]
#         }
#         for src in sources.values()
#     ]


# def get_enabled_source_ids(admin_id: int):
#     db = SessionLocal()
#     try:
#         rows = db.query(Document.id).filter(
#             Document.admin_id == admin_id,
#             Document.is_enabled == True
#         ).all()
#         return [str(r.id) for r in rows]
#     finally:
#         db.close()


# def ask_question_from_db(query, system_prompt, history, admin_id):

#     # =========================
#     # 🔹 BASIC VALIDATION
#     # =========================
#     if not query or len(query.strip()) < 3:
#         return {
#             "answer": "Please ask a valid question.",
#             "sources": []
#         }

#     try:
#         # =========================
#         # 🔹 BUILD SEARCH QUERY
#         # =========================
#         search_query = build_search_query(query, history)

#         # =========================
#         # 🔹 EMBEDDING
#         # =========================
#         query_embedding = embedding.embed_query(search_query)

#         # =========================
#         # 🔹 COLLECTION LOAD
#         # =========================
#         collection = get_collection(admin_id)

#         if collection.count() == 0:
#             return {
#                 "answer": FALLBACK_ANSWER,
#                 "sources": []
#             }

#         # =========================
#         # 🔹 FILTER CONDITION
#         # =========================
#         where = {
#             "$and": [
#                 {"type": "kb"},
#                 {"admin_id": admin_id}
#             ]
#         }

#         # =========================
#         # 🔹 VECTOR SEARCH
#         # =========================
#         results = collection.query(
#             query_embeddings=[query_embedding],
#             n_results=20,   # 🔥 increased recall
#             include=["documents", "distances", "metadatas"],
#             where=where
#         )

#     except Exception as e:
#         print("❌ RAG RETRIEVAL ERROR:", str(e))
#         return {
#             "answer": "Temporary error, please try again",
#             "sources": []
#         }

#     # =========================
#     # 🔹 EXTRACT RESULTS
#     # =========================
#     docs = results.get("documents", [[]])[0]
#     dists = results.get("distances", [[]])[0]
#     metas = results.get("metadatas", [[]])[0]

#     # =========================
#     # 🔥 SMART PIPELINE
#     # =========================

#     # 1️⃣ Dynamic filter + dedupe
#     filtered = dynamic_dedupe_filter(docs, dists, metas)

#     # 2️⃣ Batch validation (DB check)
#     validated = filter_active_results_batch(filtered, admin_id)

#     # 3️⃣ Re-ranking (smart ordering)
#     top_results = rerank_results(query, validated, top_k=5)

#     # =========================
#     # 🔹 EMPTY CHECK
#     # =========================
#     if not top_results:
#         if not filtered:
#             print("⚠️ No results after dynamic filter")
#         return {
#             "answer": FALLBACK_ANSWER,
#             "sources": []
#         }

#     # =========================
#     # 🔹 BUILD CONTEXT
#     # =========================
#     context = build_context(top_results)

#     if not context.strip():
#         return {
#             "answer": FALLBACK_ANSWER,
#             "sources": []
#         }

#     # =========================
#     # 🔹 SAFE HISTORY
#     # =========================
#     safe_history = [
#         {"question": h.get("question", "")}
#         for h in history
#         if h.get("question") and len(h.get("question").strip()) >= 3
#     ]

#     # =========================
#     # 🔹 PROMPT BUILD
#     # =========================
#     final_prompt = build_prompt(query, context, system_prompt, safe_history)

#     # =========================
#     # 🔹 DEBUG LOGS (OPTIONAL)
#     # =========================
#     print("📊 Collection count:", collection.count())
#     print("📄 Documents fetched:", len(docs))
#     print("📏 Distances sample:", dists[:5])

#     # =========================
#     # 🔹 LLM CALL
#     # =========================
#     try:
#         answer = llm.invoke(final_prompt)
#         answer = answer.strip() if isinstance(answer, str) else str(answer)
#     except Exception as e:
#         print("❌ LLM ERROR:", str(e))
#         return {
#             "answer": "Temporary error, please try again",
#             "sources": []
#         }

#     # =========================
#     # 🔹 SOURCE EXTRACTION
#     # =========================
#     sources = extract_sources(top_results)

#     # =========================
#     # 🔹 FINAL OUTPUT
#     # =========================
#     return {
#         "answer": normalize_answer(answer),
#         "sources": sources
#     }


# # Query
# #  ↓
# # Clean + History Merge
# #  ↓
# # Embedding
# #  ↓
# # Top 20 Retrieval
# #  ↓
# # Dynamic Filter + Dedup
# #  ↓
# # Batch Validation
# #  ↓
# # Re-ranking
# #  ↓
# # Top 5
# #  ↓
# # Token-safe Context
# #  ↓
# # Prompt
# #  ↓
# # LLM
# #  ↓
# # Answer + Sources