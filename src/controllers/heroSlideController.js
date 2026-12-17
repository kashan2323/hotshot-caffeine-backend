import HeroSlide from '../models/HeroSlide.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

/** GET /api/hero-slides */
export const listHeroSlides = asyncHandler(async (req, res) => {
  const filter = {};
  if (!req.admin || req.query.all !== 'true') filter.active = true;
  const slides = await HeroSlide.find(filter).sort({ order: 1, id: 1 }).lean();
  return sendSuccess(res, { slides });
});

/** POST /api/hero-slides — admin */
export const createHeroSlide = asyncHandler(async (req, res) => {
  const exists = await HeroSlide.findOne({ id: req.body.id });
  if (exists) throw ApiError.conflict(`Slide id ${req.body.id} already exists.`);

  const slide = await HeroSlide.create({
    id: req.body.id,
    kicker: req.body.kicker,
    title: req.body.title,
    accent: req.body.accent,
    text: req.body.text,
    image: req.body.image,
    tag: req.body.tag,
    name: req.body.name,
    price: req.body.price,
    cta: req.body.cta,
    order: req.body.order,
    active: req.body.active,
  });

  return sendSuccess(res, { slide }, 201, 'Hero slide created.');
});

/** PUT /api/hero-slides/:id — admin */
export const updateHeroSlide = asyncHandler(async (req, res) => {
  const slide = await HeroSlide.findOne({ id: Number(req.params.id) });
  if (!slide) throw ApiError.notFound('Hero slide not found.');

  const allowed = ['kicker', 'title', 'accent', 'text', 'image', 'tag', 'name', 'price', 'cta', 'order', 'active'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) slide[key] = req.body[key];
  }

  await slide.save();
  return sendSuccess(res, { slide }, 200, 'Hero slide updated.');
});

/** DELETE /api/hero-slides/:id — admin */
export const deleteHeroSlide = asyncHandler(async (req, res) => {
  const slide = await HeroSlide.findOne({ id: Number(req.params.id) });
  if (!slide) throw ApiError.notFound('Hero slide not found.');
  await slide.deleteOne();
  return sendSuccess(res, { id: slide.id }, 200, 'Hero slide deleted.');
});
