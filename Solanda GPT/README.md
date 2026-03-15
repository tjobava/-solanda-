# PandaPet Clone

This project recreates the Replit app locally by serving the captured production frontend and a local mock API.

## Run locally

```bash
npm start
```

Then open `http://localhost:3000`.

## Deploy publicly

This project is ready to deploy as a Node web service.

### Render

1. Create a new GitHub repo and upload this folder.
2. In Render, create a new `Web Service` from that repo.
3. Use:
   - Build command: `npm install`
   - Start command: `npm start`
4. Render will provide a public URL.

### Railway

1. Create a new GitHub repo and upload this folder.
2. In Railway, create a new project from the repo.
3. Railway should detect the Node app automatically.
4. Set the start command to `npm start` if needed.

### Docker hosts

This repo also includes a `Dockerfile`, so it can be deployed to any Docker-compatible platform.
