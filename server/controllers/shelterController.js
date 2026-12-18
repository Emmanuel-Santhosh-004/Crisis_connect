import Shelter, { SHELTER_STATUSES, SHELTER_TYPES } from "../models/Shelter.js";
import { cleanText, isValidObjectId, normalizeSkills, parseCoordinates } from "../utils/validators.js";
import { logAdminActivity } from "../utils/logAdminActivity.js";
import { broadcastEvent } from "../utils/realtime.js";

export async function getShelters(req, res, next) {
  try {
    const { q, type, status } = req.query;
    const filter = {};
    if (type && type !== "All") filter.type = type;
    if (status && status !== "All") filter.status = status;
    if (q) {
      const regex = { $regex: cleanText(q, 100), $options: "i" };
      filter.$or = [{ name: regex }, { location: regex }, { resourcesAvailable: regex }];
    }

    const shelters = await Shelter.find(filter).sort({ updatedAt: -1 }).limit(100);
    res.json({ shelters });
  } catch (error) {
    next(error);
  }
}

export async function createShelter(req, res, next) {
  try {
    const { name, type, location, coordinates, lat, lng, capacity, occupied, resourcesAvailable, contactPhone, status, notes } = req.body;

    if (!name || !type || !location || !contactPhone) {
      return res.status(400).json({ message: "Name, type, location, and contact phone are required" });
    }
    if (!SHELTER_TYPES.includes(type)) {
      return res.status(400).json({ message: "Invalid shelter or resource hub type" });
    }
    if (status && !SHELTER_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid shelter status" });
    }

    const parsedCoords = parseCoordinates(coordinates, lat, lng);
    const cap = Math.max(0, Number(capacity) || 0);
    const occ = Math.max(0, Math.min(cap || Number.MAX_SAFE_INTEGER, Number(occupied) || 0));

    const shelter = await Shelter.create({
      name: cleanText(name, 160),
      type,
      location: cleanText(location, 200),
      coordinates: parsedCoords || { lat: null, lng: null },
      capacity: cap,
      occupied: occ,
      resourcesAvailable: normalizeSkills(resourcesAvailable),
      contactPhone: cleanText(contactPhone, 40),
      status: status || "Open",
      notes: cleanText(notes || "", 1000),
      updatedBy: req.user._id
    });

    await logAdminActivity({
      adminId: req.user._id,
      action: "SHELTER_CREATED",
      description: `Created ${shelter.type} "${shelter.name}" at ${shelter.location}`,
      targetModel: "System",
      relatedRecord: shelter._id
    });

    broadcastEvent("shelter:updated", { id: shelter._id });
    res.status(201).json({ message: "Relief hub created successfully", shelter });
  } catch (error) {
    next(error);
  }
}

export async function updateShelter(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid shelter ID" });
    }
    const shelter = await Shelter.findById(req.params.id);
    if (!shelter) return res.status(404).json({ message: "Relief hub not found" });

    const { name, type, location, coordinates, lat, lng, capacity, occupied, resourcesAvailable, contactPhone, status, notes } = req.body;

    if (type && !SHELTER_TYPES.includes(type)) {
      return res.status(400).json({ message: "Invalid shelter type" });
    }
    if (status && !SHELTER_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid shelter status" });
    }

    if (name !== undefined) shelter.name = cleanText(name, 160);
    if (type !== undefined) shelter.type = type;
    if (location !== undefined) shelter.location = cleanText(location, 200);
    const parsedCoords = parseCoordinates(coordinates, lat, lng);
    if (parsedCoords) shelter.coordinates = parsedCoords;
    if (capacity !== undefined) shelter.capacity = Math.max(0, Number(capacity) || 0);
    if (occupied !== undefined) shelter.occupied = Math.max(0, Number(occupied) || 0);
    if (resourcesAvailable !== undefined) shelter.resourcesAvailable = normalizeSkills(resourcesAvailable);
    if (contactPhone !== undefined) shelter.contactPhone = cleanText(contactPhone, 40);
    if (status !== undefined) shelter.status = status;
    if (notes !== undefined) shelter.notes = cleanText(notes, 1000);
    shelter.updatedBy = req.user._id;

    await shelter.save();

    await logAdminActivity({
      adminId: req.user._id,
      action: "SHELTER_UPDATED",
      description: `Updated ${shelter.name} (${shelter.status}, ${shelter.occupied}/${shelter.capacity})`,
      targetModel: "System",
      relatedRecord: shelter._id
    });

    broadcastEvent("shelter:updated", { id: shelter._id });
    res.json({ message: "Relief hub updated", shelter });
  } catch (error) {
    next(error);
  }
}

export async function deleteShelter(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid shelter ID" });
    }
    const shelter = await Shelter.findById(req.params.id);
    if (!shelter) return res.status(404).json({ message: "Relief hub not found" });

    const name = shelter.name;
    await shelter.deleteOne();

    await logAdminActivity({
      adminId: req.user._id,
      action: "SHELTER_DELETED",
      description: `Removed relief hub "${name}"`,
      targetModel: "System",
      relatedRecord: shelter._id
    });

    broadcastEvent("shelter:updated", { id: shelter._id });
    res.json({ message: "Relief hub removed" });
  } catch (error) {
    next(error);
  }
}
