#!/usr/bin/env node
import { main } from "../bin/design-harness.js";
await main(["geometry-diff", ...process.argv.slice(2)]);
