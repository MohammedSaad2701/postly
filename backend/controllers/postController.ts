import { Response, NextFunction } from "express";
import { compose } from "../services/composer.js";
import { Generation } from "../models/Generation.js";
import { AuthRequest } from "../middlewares/authMiddleware.js";
import { cloudinary } from "../config/cloudinary.js";
import { Post } from "../models/Post.js";

export const generatePost = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) { res.status(401).json({ success: false, message: "Unauthorized" }); return; }
    const { prompt, tone = "Professional", generateImage = false } = req.body;

    if (!prompt) {
      res.status(400).json({
        success: false,
        message: "Prompt is required",
      });
      return;
    }
    if (typeof prompt !== "string") {
      res.status(400).json({ success: false, message: "Prompt must be a string" });
      return;
    }
    if (prompt.length > 1000) {
      res.status(400).json({ success: false, message: "Prompt too long (max 1000 chars)" });
      return;
    }
    const allowedTones = ["Professional", "Casual", "Funny", "Creative", "Excited"];
    if (!allowedTones.includes(tone)) {
      res.status(400).json({ success: false, message: "Invalid tone" });
      return;
    }

    if (!prompt.trim()) {
      res.status(400).json({ success: false, message: "Prompt is required" });
      return;
    }
    const { content, mediaUrl, imageError, captionFallback, illustration } = await compose(prompt.trim(), tone, generateImage);

    const generation = await Generation.create({
      user: req.user._id,
      prompt,
      content,
      mediaUrl,
      mediaType: mediaUrl ? "image" : undefined,
      tone,
      illustration,
      captionFallback,
    });

    res.status(201).json({
      success: true,
      data: generation,
      ...(imageError && { imageError }),
    });
  } catch (error) {
    next(error);
  }
};

export const getGenerations = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) { res.status(401).json({ success: false, message: "Unauthorized" }); return; }
    const generations = await Generation.find({ user: req.user._id }).sort({
      createdAt: -1,
    });

    res.status(200).json({ success: true, count: generations.length, generations });
  } catch (error) {
    next(error);
  }
};

export const getPost = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) { res.status(401).json({ success: false, message: "Unauthorized" }); return; }
    const posts = await Post.find({
      user: req.user._id,
    }).sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: posts.length, posts });
  } catch (error) {
    next(error);
  }
};

export const schedulePost = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) { res.status(401).json({ success: false, message: "Unauthorized" }); return; }
    const { content, platforms, scheduledFor, status } = req.body;
    if (!content || !platforms || !scheduledFor) {
      res.status(400).json({ success: false, message: "Content, platforms, and scheduledFor are required" });
      return;
    }
    const scheduledDate = new Date(scheduledFor);
    if (isNaN(scheduledDate.getTime()) || scheduledDate.getTime() <= Date.now()) {
      res.status(400).json({ success: false, message: "Invalid scheduledFor date" });
      return;
    }

    let parsePlatforms = platforms;
    if (typeof platforms === "string") {
      try {
        parsePlatforms = JSON.parse(platforms);
      } catch (e) {
        parsePlatforms = platforms.split(",").map((p: string) => p.trim());
      }
    }

    let mediaUrl: string | undefined = req.body.mediaUrl;
    let mediaType: "image" | "video" | undefined = req.body.mediaType;

    if (req.body.storedImageId && !req.file) {
      const stored = await Generation.findOne({ _id: req.body.storedImageId, user: req.user._id });
      if (!stored?.mediaUrl) {
        res.status(404).json({ success: false, message: "Saved image unavailable" });
        return;
      }
      mediaUrl = stored.mediaUrl;
      if (mediaUrl.startsWith("data:image/")) {
        try {
          const upload = await cloudinary.uploader.upload(mediaUrl, { folder: "saas_social_posts", timeout: 15000 });
          if (!upload.secure_url) throw new Error("Missing image URL");
          mediaUrl = upload.secure_url;
          stored.mediaUrl = mediaUrl;
          await stored.save();
        } catch {
          res.status(503).json({ success: false, message: "Check Cloudinary credentials before scheduling. Your image is saved." });
          return;
        }
      }
      mediaType = "image";
    }

    if (req.file) {
      const result = await new Promise<any>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            resource_type: "auto",
            folder: "saas_social_posts",
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );
        stream.end(req.file!.buffer);
      });
      mediaUrl = result.secure_url;
      mediaType = result.resource_type === "video" ? "video" : "image";
    }

    const post = await Post.create({
      user: req.user._id,
      content,
      platforms: parsePlatforms,
      mediaUrl,
      mediaType,
      scheduledFor: scheduledDate,
      status: status || "scheduled",
    });

    res.status(201).json({ success: true, post });
  } catch (error) {
    next(error);
  }
};