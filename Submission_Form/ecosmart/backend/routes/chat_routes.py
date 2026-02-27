"""
chat_routes.py — Antivity AI Eco Chatbot
Uses local Ollama (llama3) for context-aware eco guidance.
Chat history stored in SQLite (ChatMessage table).
"""

import logging
import datetime
import requests as http_requests

from flask import Blueprint, request, jsonify

# We import helpers from the parent app_lite module at runtime
# to avoid circular imports — the blueprint is registered AFTER the app is built.

chat_bp = Blueprint("chat", __name__, url_prefix="/api")

logger = logging.getLogger(__name__)

OLLAMA_URL = "http://localhost:11434/api/generate"
OLLAMA_MODEL = "llama3"

# ---------------------------------------------------------------------------
#  Helper: build context-aware system prompt
# ---------------------------------------------------------------------------

def _build_system_prompt(last_waste_type: str | None) -> str:
    base = (
        "You are Antivity EcoBot, an expert AI assistant for sustainable waste management. "
        "Give concise, actionable, encouraging advice. Use simple language. "
        "Keep replies under 200 words unless a step-by-step guide is explicitly requested."
    )

    if last_waste_type:
        wt = last_waste_type.lower()
        if "organic" in wt:
            context = (
                " The user recently classified ORGANIC waste. "
                "Focus on composting tips, home compost bins, and turning kitchen scraps into fertilizer."
            )
        elif "plastic" in wt:
            context = (
                " The user recently classified PLASTIC waste. "
                "Focus on rinsing, segregation, and plastic recycling centre drop-offs."
            )
        elif "metal" in wt:
            context = (
                " The user recently classified METAL waste. "
                "Focus on scrap metal recycling, upcycling, and local scrap dealers."
            )
        elif "paper" in wt:
            context = (
                " The user recently classified PAPER waste. "
                "Focus on paper recycling, avoiding contamination, and paper composting."
            )
        elif "e-waste" in wt or "electronic" in wt:
            context = (
                " The user recently classified E-WASTE. "
                "Focus on safe disposal at certified e-waste centres and data security."
            )
        else:
            context = " Provide general eco guidance relevant to the user's question."
    else:
        context = " Provide helpful general eco guidance."

    return base + context


# ---------------------------------------------------------------------------
#  Helper: call Ollama
# ---------------------------------------------------------------------------

def _query_ollama(prompt: str, system_prompt: str) -> str:
    payload = {
        "model": OLLAMA_MODEL,
        "prompt": prompt,
        "system": system_prompt,
        "stream": False,
    }
    try:
        resp = http_requests.post(OLLAMA_URL, json=payload, timeout=60)
        resp.raise_for_status()
        data = resp.json()
        return data.get("response", "").strip()
    except http_requests.exceptions.ConnectionError:
        logger.warning("Ollama not reachable — using fallback response.")
        return (
            "🌿 I'm your Eco Assistant! My AI brain isn't connected right now, "
            "but here's a quick tip: segregate your waste into organic, recyclable, "
            "and general bins to reduce landfill waste by up to 60%! "
            "Make sure Ollama is running locally for full AI-powered guidance."
        )
    except Exception as exc:
        logger.error("Ollama error: %s", exc)
        return "Sorry, I encountered an error. Please try again in a moment."


# ---------------------------------------------------------------------------
#  Route: POST /api/chat
# ---------------------------------------------------------------------------

@chat_bp.route("/chat", methods=["POST"])
def chat():
    """
    Protected by app-level token_required decorator applied during registration.
    We access current_user via the g object set by a before_request hook,
    OR we handle auth inline here for portability.
    """
    from app_lite import token_required_inline, db, ChatMessage, WasteRecord, User  # lazy import

    # --- Auth ---
    current_user, error_resp = token_required_inline()
    if error_resp:
        return error_resp

    # --- Payload ---
    data = request.get_json(silent=True) or {}
    message = (data.get("message") or "").strip()
    if not message:
        return jsonify({"error": "Message is required"}), 400

    # --- Context: last classified waste ---
    last_record = (
        WasteRecord.query
        .filter_by(user_id=current_user.id)
        .order_by(WasteRecord.created_at.desc())
        .first()
    )
    last_waste_type = last_record.waste_type if last_record else None

    # --- Build prompt & call Ollama ---
    system_prompt = _build_system_prompt(last_waste_type)
    reply = _query_ollama(message, system_prompt)

    # --- Persist to DB ---
    try:
        entry = ChatMessage(
            user_id=current_user.id,
            user_message=message,
            bot_reply=reply,
            waste_context=last_waste_type,
        )
        db.session.add(entry)
        db.session.commit()
    except Exception as exc:
        logger.error("Failed to save chat message: %s", exc)
        db.session.rollback()

    return jsonify({
        "reply": reply,
        "waste_context": last_waste_type,
        "timestamp": datetime.datetime.utcnow().isoformat() + "Z",
    })


# ---------------------------------------------------------------------------
#  Route: GET /api/chat/history
# ---------------------------------------------------------------------------

@chat_bp.route("/chat/history", methods=["GET"])
def chat_history():
    from app_lite import token_required_inline, ChatMessage  # lazy import

    current_user, error_resp = token_required_inline()
    if error_resp:
        return error_resp

    limit = min(int(request.args.get("limit", 20)), 50)
    messages = (
        ChatMessage.query
        .filter_by(user_id=current_user.id)
        .order_by(ChatMessage.created_at.desc())
        .limit(limit)
        .all()
    )

    history = [
        {
            "id": m.id,
            "user_message": m.user_message,
            "bot_reply": m.bot_reply,
            "waste_context": m.waste_context,
            "timestamp": m.created_at.isoformat() + "Z",
        }
        for m in reversed(messages)
    ]

    return jsonify({"history": history})
