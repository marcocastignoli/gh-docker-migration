# Sourcify Docker Migration

A Node.js tool to migrate Docker images between GitHub Container Registry organizations using the GitHub API and Skopeo.

## Prerequisites

- Node.js (v14 or higher)
- [Skopeo](https://github.com/containers/skopeo) installed on your system
- GitHub Personal Access Token with appropriate permissions

## Installation

1. Install dependencies:

```bash
npm install
```

2. Create a `.env` file in the project root:

```bash
cp .env.template .env
```

3. Add your GitHub token to `.env`:

```
GITHUB_TOKEN=your_github_personal_access_token
```

4. Install `skopeo` and login `skopeo login ghcr.io/argotorg`. You will be prompt username and password (use your GITHUB_TOKEN as pwd).

## Usage

Run the migration script:

```bash
npm start
```

The script will copy Docker images from the source organization to the destination organization, filtering out staging, master, and latest tags.

## Configuration

Edit `index.ts` to modify the source/destination organizations and package names:

```typescript
await copyImages("ethereum", "sourcify/repository", "argotorg");
```
