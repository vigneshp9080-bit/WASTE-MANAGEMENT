"""
fertilizer_routes.py — Antivity Fertilizer Marketplace
Sellers can list compost/fertilizer for sale.
Buyers can browse listings and mark purchases.
Points are awarded to sellers on successful sale.
"""

import logging
import datetime

from flask import Blueprint, request, jsonify

fertilizer_bp = Blueprint("fertilizer", __name__, url_prefix="/api/fertilizer")

logger = logging.getLogger(__name__)

SELLER_POINTS_ON_SALE = 30   # points awarded when a listing is marked sold


# ---------------------------------------------------------------------------
#  Route: POST /api/fertilizer/sell  — Create a new listing
# ---------------------------------------------------------------------------

@fertilizer_bp.route("/sell", methods=["POST"])
def create_listing():
    from app_lite import token_required_inline, db, FertilizerListing

    current_user, error_resp = token_required_inline()
    if error_resp:
        return error_resp

    data = request.get_json(silent=True) or {}

    quantity_kg = data.get("quantity_kg")
    price_per_kg = data.get("price_per_kg")
    location = (data.get("location") or "").strip()
    contact = (data.get("contact") or "").strip()
    description = (data.get("description") or "").strip()

    # Validation
    errors = []
    if quantity_kg is None:
        errors.append("quantity_kg is required")
    if price_per_kg is None:
        errors.append("price_per_kg is required")
    if not location:
        errors.append("location is required")
    if not contact:
        errors.append("contact is required")

    if errors:
        return jsonify({"error": "Validation failed", "details": errors}), 400

    try:
        quantity_kg = float(quantity_kg)
        price_per_kg = float(price_per_kg)
    except (TypeError, ValueError):
        return jsonify({"error": "quantity_kg and price_per_kg must be numbers"}), 400

    listing = FertilizerListing(
        seller_id=current_user.id,
        seller_name=current_user.name,
        quantity_kg=quantity_kg,
        price_per_kg=price_per_kg,
        location=location,
        contact=contact,
        description=description,
    )
    db.session.add(listing)
    db.session.commit()

    logger.info("New fertilizer listing #%d by user %d", listing.id, current_user.id)

    return jsonify({
        "message": "Listing created successfully!",
        "listing_id": listing.id,
        "total_price": round(quantity_kg * price_per_kg, 2),
    }), 201


# ---------------------------------------------------------------------------
#  Route: GET /api/fertilizer/market  — Browse available listings
# ---------------------------------------------------------------------------

@fertilizer_bp.route("/market", methods=["GET"])
def get_market():
    from app_lite import FertilizerListing

    status_filter = request.args.get("status", "available")
    page = max(int(request.args.get("page", 1)), 1)
    per_page = min(int(request.args.get("per_page", 20)), 50)

    query = FertilizerListing.query
    if status_filter in ("available", "sold"):
        query = query.filter_by(status=status_filter)

    total = query.count()
    listings = (
        query
        .order_by(FertilizerListing.created_at.desc())
        .offset((page - 1) * per_page)
        .limit(per_page)
        .all()
    )

    return jsonify({
        "total": total,
        "page": page,
        "per_page": per_page,
        "listings": [_serialize_listing(l) for l in listings],
    })


# ---------------------------------------------------------------------------
#  Route: POST /api/fertilizer/buy/<listing_id>  — Purchase a listing
# ---------------------------------------------------------------------------

@fertilizer_bp.route("/buy/<int:listing_id>", methods=["POST"])
def buy_listing(listing_id: int):
    from app_lite import token_required_inline, db, FertilizerListing, User

    current_user, error_resp = token_required_inline()
    if error_resp:
        return error_resp

    listing = FertilizerListing.query.get(listing_id)
    if not listing:
        return jsonify({"error": "Listing not found"}), 404

    if listing.status == "sold":
        return jsonify({"error": "This listing is already sold"}), 409

    if listing.seller_id == current_user.id:
        return jsonify({"error": "You cannot buy your own listing"}), 400

    # Mark as sold
    listing.status = "sold"
    listing.buyer_id = current_user.id
    listing.sold_at = datetime.datetime.utcnow()

    # Award points to seller
    seller = User.query.get(listing.seller_id)
    if seller:
        seller.points += SELLER_POINTS_ON_SALE
        logger.info(
            "Awarded %d points to seller user #%d for listing #%d",
            SELLER_POINTS_ON_SALE, seller.id, listing_id
        )

    db.session.commit()

    return jsonify({
        "message": "Purchase successful! Seller has been notified.",
        "listing": _serialize_listing(listing),
        "seller_contact": listing.contact,
        "points_awarded_to_seller": SELLER_POINTS_ON_SALE,
    })


# ---------------------------------------------------------------------------
#  Route: GET /api/fertilizer/my-listings  — Seller's own listings
# ---------------------------------------------------------------------------

@fertilizer_bp.route("/my-listings", methods=["GET"])
def my_listings():
    from app_lite import token_required_inline, FertilizerListing

    current_user, error_resp = token_required_inline()
    if error_resp:
        return error_resp

    listings = (
        FertilizerListing.query
        .filter_by(seller_id=current_user.id)
        .order_by(FertilizerListing.created_at.desc())
        .all()
    )

    return jsonify({
        "total": len(listings),
        "listings": [_serialize_listing(l) for l in listings],
    })


# ---------------------------------------------------------------------------
#  Route: DELETE /api/fertilizer/<listing_id>  — Remove own listing
# ---------------------------------------------------------------------------

@fertilizer_bp.route("/<int:listing_id>", methods=["DELETE"])
def delete_listing(listing_id: int):
    from app_lite import token_required_inline, db, FertilizerListing

    current_user, error_resp = token_required_inline()
    if error_resp:
        return error_resp

    listing = FertilizerListing.query.get(listing_id)
    if not listing:
        return jsonify({"error": "Listing not found"}), 404

    if listing.seller_id != current_user.id and current_user.role != "admin":
        return jsonify({"error": "Not authorized to delete this listing"}), 403

    if listing.status == "sold":
        return jsonify({"error": "Cannot delete a sold listing"}), 400

    db.session.delete(listing)
    db.session.commit()

    return jsonify({"message": "Listing deleted successfully"})


# ---------------------------------------------------------------------------
#  Serializer helper
# ---------------------------------------------------------------------------

def _serialize_listing(listing) -> dict:
    return {
        "id": listing.id,
        "seller_name": listing.seller_name,
        "quantity_kg": listing.quantity_kg,
        "price_per_kg": listing.price_per_kg,
        "total_price": round(listing.quantity_kg * listing.price_per_kg, 2),
        "location": listing.location,
        "contact": listing.contact,
        "description": listing.description,
        "status": listing.status,
        "created_at": listing.created_at.isoformat() + "Z",
        "sold_at": listing.sold_at.isoformat() + "Z" if listing.sold_at else None,
    }
