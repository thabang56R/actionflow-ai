import { Router } from "express";
import { z } from "zod";

import { OrganiserService } from
  "../services/organiser.service.js";

import {
  createNoteSchema,
  createProjectSchema,
  updateTaskSchema,
  taskFilterSchema,
  dateSchema,
} from "../schemas/organiser.schema.js";

const idSchema = z.coerce.number().int().positive();

function localDate() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function createOrganiserRouter(
  service: OrganiserService
) {
  const router = Router();

  router.get("/projects", (_req, res) => {
    res.json(service.listProjects());
  });

  router.post("/projects", (req, res) => {
    const input = createProjectSchema.parse(req.body);

    res.status(201).json(
      service.createProject(input.name)
    );
  });

  router.get("/notes", (_req, res) => {
    res.json(service.listNotes());
  });

  router.post("/notes", (req, res) => {
    const input = createNoteSchema.parse(req.body);

    res.status(201).json(
      service.createNote(input)
    );
  });

  router.get("/notes/:id", (req, res) => {
    const id = idSchema.parse(req.params.id);

    res.json(service.getNote(id));
  });

  router.delete("/notes/:id", (req, res) => {
    const id = idSchema.parse(req.params.id);

    service.deleteNote(id);

    res.status(204).end();
  });

  router.get("/tasks", (req, res) => {
    const filters = taskFilterSchema.parse(req.query);

    res.json(service.listTasks(filters));
  });

  router.get("/tasks/:id", (req, res) => {
    const id = idSchema.parse(req.params.id);

    res.json(service.getTask(id));
  });

  router.patch("/tasks/:id", (req, res) => {
    const id = idSchema.parse(req.params.id);
    const input = updateTaskSchema.parse(req.body);

    res.json(service.updateTask(id, input));
  });

  router.delete("/tasks/:id", (req, res) => {
    const id = idSchema.parse(req.params.id);

    service.deleteTask(id);

    res.status(204).end();
  });

  router.get("/dashboard", (req, res) => {
    const today = req.query.today === undefined
      ? localDate()
      : dateSchema.parse(req.query.today);

    res.json(service.getDashboard(today));
  });

  return router;
}
