import LostFound, {
  LOST_FOUND_CATEGORIES,
  LOST_FOUND_TYPES
} from "../models/LostFound.js";
import {
  cleanText,
  isValidObjectId,
  isValidPhone,
  maskContact,
  parseCoordinates
} from "../utils/validators.js";
import { deleteUploadedFile } from "../middleware/uploadMiddleware.js";
import { notifyUsers } from "../utils/realtime.js";

function serializeLostFound(doc, currentUser) {
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  const posterId = obj.postedBy?._id?.toString() || obj.postedBy?.toString();
  const isOwner = Boolean(currentUser && posterId === currentUser.userId);
  const isAdmin = Boolean(currentUser && currentUser.role === "admin");

  const claims = Array.isArray(obj.claims) ? obj.claims : [];
  const myClaim = currentUser
    ? claims.find((c) => (c.claimant?._id?.toString() || c.claimant?.toString()) === currentUser.userId) || null
    : null;

  const verifiedClaim = claims.find((c) => c.status === "Verified") || null;

  // Reveal the finder/poster's full contact to:
  // 1) the poster themselves, 2) admin, or 3) the verified owner/claimant!
  const canSeeContact = Boolean(isOwner || isAdmin || (myClaim && myClaim.status === "Verified"));

  return {
    _id: obj._id,
    title: obj.title,
    type: obj.type,
    category: obj.category,
    description: obj.description,
    location: obj.location,
    coordinates: obj.coordinates || { lat: null, lng: null },
    date: obj.date,
    contact: canSeeContact
      ? obj.contact
      : currentUser
      ? maskContact(obj.contact)
      : "Sign in & verify ownership to view contact",
    contactProtected: !canSeeContact,
    verificationHint: obj.verificationHint,
    image: obj.image,
    status: obj.status,
    postedBy: obj.postedBy,
    recoveredAt: obj.recoveredAt,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
    claimCount: claims.length,
    myClaim: myClaim
      ? {
          _id: myClaim._id,
          status: myClaim.status,
          proofDetails: myClaim.proofDetails,
          verificationAnswer: myClaim.verificationAnswer || "",
          ownerConfirmedReceipt: Boolean(myClaim.ownerConfirmedReceipt),
          ownerReceiptNote: myClaim.ownerReceiptNote || "",
          receivedAt: myClaim.receivedAt || null,
          reviewedAt: myClaim.reviewedAt || null,
          createdAt: myClaim.createdAt
        }
      : null,
    verifiedSummary: verifiedClaim
      ? {
          claimantName: verifiedClaim.claimantName,
          ownerConfirmedReceipt: Boolean(verifiedClaim.ownerConfirmedReceipt),
          ownerReceiptNote: verifiedClaim.ownerReceiptNote || "",
          receivedAt: verifiedClaim.receivedAt || null
        }
      : null,
    claims: isOwner || isAdmin ? claims : undefined,
    isOwner
  };
}

export async function getLostFoundList(req, res, next) {
  try {
    const { q, type, category, status, location, mine } = req.query;
    const filter = {};

    if (type && type !== "All") filter.type = type;
    if (category && category !== "All") filter.category = category;
    if (status && status !== "All") filter.status = status;
    if (location) filter.location = { $regex: cleanText(location, 100), $options: "i" };
    if (mine === "true" && req.user) filter.postedBy = req.user._id;

    if (q) {
      const regex = { $regex: cleanText(q, 100), $options: "i" };
      filter.$or = [{ title: regex }, { description: regex }, { location: regex }, { category: regex }];
    }

    const items = await LostFound.find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .populate("postedBy", "name");

    res.json({
      items: items.map((item) => serializeLostFound(item, req.user))
    });
  } catch (error) {
    next(error);
  }
}

export async function getLostFoundById(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid notice ID" });
    }

    const item = await LostFound.findById(req.params.id).populate("postedBy", "name");
    if (!item) {
      return res.status(404).json({ message: "Lost & Found notice not found" });
    }

    res.json({ item: serializeLostFound(item, req.user) });
  } catch (error) {
    next(error);
  }
}

export async function createLostFound(req, res, next) {
  try {
    const {
      title,
      type,
      category,
      description,
      location,
      coordinates,
      lat,
      lng,
      latitude,
      longitude,
      date,
      contact,
      verificationHint
    } = req.body;

    if (!title || !type || !category || !description || !location || !contact) {
      return res.status(400).json({
        message: "Title, type, category, description, location, and 10-digit contact number are required"
      });
    }
    if (!isValidPhone(String(contact))) {
      return res.status(400).json({
        message: "Contact phone number must contain only digits and be exactly 10 digits"
      });
    }
    if (!LOST_FOUND_TYPES.includes(type)) {
      return res.status(400).json({ message: "Type must be Lost or Found" });
    }
    if (!LOST_FOUND_CATEGORIES.includes(category)) {
      return res.status(400).json({ message: "Invalid item category" });
    }

    const imagePath = req.file ? `/uploads/${req.file.filename}` : "";
    const parsedCoords = parseCoordinates(coordinates, lat ?? latitude, lng ?? longitude);

    const item = await LostFound.create({
      title: cleanText(title, 160),
      type,
      category,
      description: cleanText(description, 2000),
      location: cleanText(location, 200),
      coordinates: parsedCoords || { lat: null, lng: null },
      date: date ? new Date(date) : new Date(),
      contact: String(contact).trim(),
      verificationHint: cleanText(verificationHint || "", 300),
      image: imagePath,
      status: "Active",
      postedBy: req.user._id
    });

    const populated = await LostFound.findById(item._id).populate("postedBy", "name");

    res.status(201).json({
      message: `${type} item notice published successfully`,
      item: serializeLostFound(populated, req.user)
    });
  } catch (error) {
    next(error);
  }
}

export async function updateLostFound(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid notice ID" });
    }

    const item = await LostFound.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: "Lost & Found notice not found" });
    }

    const isOwner = item.postedBy.toString() === req.user.userId;
    const isAdmin = req.user.role === "admin";
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "You are not authorized to edit this notice" });
    }

    const {
      title,
      type,
      category,
      description,
      location,
      coordinates,
      lat,
      lng,
      latitude,
      longitude,
      date,
      contact,
      verificationHint
    } = req.body;

    if (type && !LOST_FOUND_TYPES.includes(type)) {
      return res.status(400).json({ message: "Invalid post type" });
    }
    if (category && !LOST_FOUND_CATEGORIES.includes(category)) {
      return res.status(400).json({ message: "Invalid category" });
    }
    if (contact !== undefined && !isValidPhone(String(contact))) {
      return res.status(400).json({ message: "Contact phone number must be exactly 10 digits" });
    }

    if (title !== undefined) item.title = cleanText(title, 160);
    if (type !== undefined) item.type = type;
    if (category !== undefined) item.category = category;
    if (description !== undefined) item.description = cleanText(description, 2000);
    if (location !== undefined) item.location = cleanText(location, 200);
    const parsedCoords = parseCoordinates(coordinates, lat ?? latitude, lng ?? longitude);
    if (parsedCoords) item.coordinates = parsedCoords;
    if (date !== undefined) item.date = new Date(date);
    if (contact !== undefined) item.contact = String(contact).trim();
    if (verificationHint !== undefined) item.verificationHint = cleanText(verificationHint, 300);
    if (req.file) {
      deleteUploadedFile(item.image);
      item.image = `/uploads/${req.file.filename}`;
    }

    await item.save();
    const populated = await LostFound.findById(item._id).populate("postedBy", "name");

    res.json({
      message: "Notice updated successfully",
      item: serializeLostFound(populated, req.user)
    });
  } catch (error) {
    next(error);
  }
}

export async function submitClaim(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid notice ID" });
    }

    const item = await LostFound.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: "Lost & Found notice not found" });
    }
    if (item.postedBy.toString() === req.user.userId) {
      return res.status(400).json({ message: "You cannot submit a claim on your own notice" });
    }
    if (item.status === "Recovered" || item.status === "Verified") {
      return res.status(400).json({ message: "This item already has a verified owner or has been recovered" });
    }

    const { proofDetails, verificationAnswer, claimantContact } = req.body;
    if (!proofDetails || !claimantContact) {
      return res.status(400).json({
        message: "Authentic ownership proof details and 10-digit contact number are required"
      });
    }
    if (cleanText(proofDetails, 1000).length < 10) {
      return res.status(400).json({
        message: "Please provide detailed authentic proof (at least 10 characters) so the finder can verify you"
      });
    }
    if (item.verificationHint && !cleanText(verificationAnswer || "", 500)) {
      return res.status(400).json({
        message: "Please answer the finder's verification clue/question"
      });
    }
    if (!isValidPhone(String(claimantContact))) {
      return res.status(400).json({
        message: "Your contact phone number must contain only digits and be exactly 10 digits"
      });
    }

    const alreadyClaimed = item.claims.find(
      (c) => c.claimant.toString() === req.user.userId && c.status === "Pending"
    );
    if (alreadyClaimed) {
      return res.status(409).json({ message: "You already have a pending claim for this item" });
    }

    item.claims.push({
      claimant: req.user._id,
      claimantName: req.user.name,
      claimantContact: String(claimantContact).trim(),
      proofDetails: cleanText(proofDetails, 1000),
      verificationAnswer: cleanText(verificationAnswer || "", 500),
      status: "Pending"
    });
    item.status = "Claimed";

    await item.save();
    await notifyUsers([item.postedBy], {
      type: "lostfound",
      title: `New Ownership Claim: ${item.title}`,
      message: `${req.user.name} submitted an authentic ownership claim for "${item.title}". Review and verify ownership.`,
      link: "/lost-found"
    });
    const populated = await LostFound.findById(item._id).populate("postedBy", "name");

    res.status(201).json({
      message: "Ownership claim submitted. Once the finder verifies your proof, you will be notified and see their contact info.",
      item: serializeLostFound(populated, req.user)
    });
  } catch (error) {
    next(error);
  }
}

export async function verifyClaim(req, res, next) {
  try {
    const { id, claimId } = req.params;
    const { decision } = req.body;

    if (!isValidObjectId(id) || !isValidObjectId(claimId)) {
      return res.status(400).json({ message: "Invalid ID" });
    }
    if (!["Verified", "Rejected"].includes(decision)) {
      return res.status(400).json({ message: "Decision must be Verified or Rejected" });
    }

    const item = await LostFound.findById(id);
    if (!item) {
      return res.status(404).json({ message: "Notice not found" });
    }

    const isOwner = item.postedBy.toString() === req.user.userId;
    const isAdmin = req.user.role === "admin";
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "Only the finder/poster or an administrator can verify claims" });
    }

    const claim = item.claims.id(claimId);
    if (!claim) {
      return res.status(404).json({ message: "Claim not found" });
    }

    claim.status = decision;
    claim.reviewedAt = new Date();

    if (decision === "Verified") {
      // Mark item Verified (ready for handover) and unlock finder contact for the verified owner!
      item.status = "Verified";
      item.claims.forEach((other) => {
        if (other._id.toString() !== claimId && other.status === "Pending") {
          other.status = "Rejected";
          other.reviewedAt = new Date();
        }
      });

      await notifyUsers([claim.claimant], {
        type: "lostfound",
        title: "You Are Verified!",
        message: `You are verified as the owner of "${item.title}"! Contact the finder at ${item.contact} to collect your item, then confirm receipt in Lost & Found.`,
        link: "/lost-found"
      });
    } else {
      const hasPending = item.claims.some((c) => c.status === "Pending");
      if (!hasPending && item.status !== "Recovered" && item.status !== "Verified") {
        item.status = "Active";
      }

      await notifyUsers([claim.claimant], {
        type: "lostfound",
        title: "Ownership Claim Not Verified",
        message: `Your ownership claim for "${item.title}" was rejected because the proof could not be verified.`,
        link: "/lost-found"
      });
    }

    await item.save();
    const populated = await LostFound.findById(item._id).populate("postedBy", "name");

    res.json({
      message:
        decision === "Verified"
          ? "Owner verified! The owner has been notified and can now view your full contact number to collect the item."
          : "Claim rejected and claimant notified.",
      item: serializeLostFound(populated, req.user)
    });
  } catch (error) {
    next(error);
  }
}

export async function confirmReceipt(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid notice ID" });
    }

    const item = await LostFound.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: "Lost & Found notice not found" });
    }

    const verifiedClaim = item.claims.find(
      (c) => c.claimant.toString() === req.user.userId && c.status === "Verified"
    );

    if (!verifiedClaim) {
      return res.status(403).json({
        message: "Only the verified owner of this item can confirm receipt"
      });
    }

    if (verifiedClaim.ownerConfirmedReceipt) {
      return res.status(400).json({ message: "You have already confirmed receipt of this item" });
    }

    const receiptNote = cleanText(req.body?.ownerReceiptNote || "", 600);
    if (!receiptNote || receiptNote.length < 5) {
      return res.status(400).json({
        message: "Please write a brief confirmation response verifying that you received the item"
      });
    }

    verifiedClaim.ownerConfirmedReceipt = true;
    verifiedClaim.ownerReceiptNote = receiptNote;
    verifiedClaim.receivedAt = new Date();

    item.status = "Recovered";
    item.recoveredAt = new Date();

    await item.save();

    await notifyUsers([item.postedBy], {
      type: "lostfound",
      title: `Item Receipt Confirmed: ${item.title}`,
      message: `${req.user.name} confirmed they received "${item.title}": "${receiptNote}"`,
      link: "/lost-found"
    });

    const populated = await LostFound.findById(item._id).populate("postedBy", "name");

    res.json({
      message: "Receipt confirmed! The item is now marked as Recovered and a confirmation response has been sent to the finder.",
      item: serializeLostFound(populated, req.user)
    });
  } catch (error) {
    next(error);
  }
}

export async function markRecovered(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid notice ID" });
    }

    const item = await LostFound.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: "Lost & Found notice not found" });
    }

    const isOwner = item.postedBy.toString() === req.user.userId;
    const isAdmin = req.user.role === "admin";
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "Only the poster or an administrator can mark this item recovered" });
    }

    item.status = "Recovered";
    item.recoveredAt = new Date();
    await item.save();

    const populated = await LostFound.findById(item._id).populate("postedBy", "name");

    res.json({
      message: "Item marked as recovered",
      item: serializeLostFound(populated, req.user)
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteLostFound(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid notice ID" });
    }

    const item = await LostFound.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: "Notice not found" });
    }

    const isOwner = item.postedBy.toString() === req.user.userId;
    const isAdmin = req.user.role === "admin";
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "You are not authorized to delete this notice" });
    }

    deleteUploadedFile(item.image);
    await item.deleteOne();
    res.json({ message: "Notice deleted successfully" });
  } catch (error) {
    next(error);
  }
}
