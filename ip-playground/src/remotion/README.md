# Remotion preview (first try)

Reuses the playground `PuzzleAgent` view module. This is a preview/export hook, not a second character implementation.

From the playground root:

```bash
npm run remotion:studio
```

Opens Remotion Studio for the `MainAgent` composition (3s, 1080², a gentle Y-axis sway plus a blink).

```bash
npm run remotion:render
```

Writes `out/main-agent.mp4`. Create the `out/` folder if needed.

The Vite playground on port 9002 is separate and should stay running as `npm run dev`.
