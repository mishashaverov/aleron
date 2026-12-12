#!/usr/bin/env node
import { main } from "../bin/design-harness.js";
await main(["pixel-diff", ...process.argv.slice(2)]);
