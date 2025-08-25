import { Octokit } from "@octokit/core";
import { execSync } from "child_process";
import dotenv from "dotenv";
dotenv.config();

const octokit = new Octokit({
  auth: process.env.GITHUB_TOKEN,
});

function getPackageVersions(org: string, packageName: string, page: number) {
  return octokit.request(
    "GET /orgs/{org}/packages/{package_type}/{package_name}/versions?page={page}&per_page=100",
    {
      org,
      package_type: "container",
      package_name: packageName,
      page,
      headers: {
        "X-GitHub-Api-Version": "2022-11-28",
      },
    }
  );
}

async function copyImages(
  sourceOrg: string,
  packageName: string,
  destinationOrg: string
) {
  let allVersions: any[] = [];
  let page = 1;
  let hasMorePages = true;

  while (hasMorePages) {
    const res = await getPackageVersions(sourceOrg, packageName, page);
    allVersions.push(...res.data);

    if (res.data.length < 100) {
      hasMorePages = false;
    } else {
      page++;
    }
  }

  const result: {
    name: string;
    version: string;
  }[] = [];

  allVersions.forEach((v: any) => {
    v.metadata.container.tags.forEach((tag: string) => {
      if (
        !tag.includes("staging") &&
        !tag.includes("master") &&
        !tag.includes("latest") &&
        tag !== "master" &&
        tag !== "latest"
      ) {
        result.push({
          name: v.name,
          version: tag,
        });
      }
    });
  });

  // Sort by version (smallest first)
  result.sort((a, b) => {
    // Extract base version (e.g., "3.3.0" from "3.3.0-amd64")
    const getBaseVersion = (version: string) => version.split("-")[0];
    const getArch = (version: string) => version.split("-")[1] || "";

    const aBase = getBaseVersion(a.version);
    const bBase = getBaseVersion(b.version);
    const aArch = getArch(a.version);
    const bArch = getArch(b.version);

    // First compare base versions
    const baseComparison = aBase.localeCompare(bBase, undefined, {
      numeric: true,
    });
    if (baseComparison !== 0) {
      return baseComparison;
    }

    // If base versions are the same, sort by architecture
    // No suffix first, then alphabetical
    if (!aArch && bArch) return -1;
    if (aArch && !bArch) return 1;
    return aArch.localeCompare(bArch);
  });

  // Copy each image using skopeo
  result.forEach((image) => {
    const sourceImage = `docker://ghcr.io/${sourceOrg}/${packageName}:${image.version}`;
    const destImage = `docker://ghcr.io/${destinationOrg}/${packageName}:${image.version}`;
    const command = `skopeo copy --multi-arch all ${sourceImage} ${destImage}`;

    console.log(`Copying: ${sourceImage} -> ${destImage}`);
    try {
      execSync(command, { stdio: "inherit" });
      console.log(`✓ Successfully copied ${image.version}`);
    } catch (error) {
      console.error(`✗ Failed to copy ${image.version}:`, error);
    }
  });

  console.log(`\nProcessed ${result.length} images for ${packageName}`);
}

// await copyImages("ethereum", "sourcify/server", "argotorg");
// await copyImages("ethereum", "sourcify/monitor", "argotorg");
await copyImages("ethereum", "sourcify/repository", "argotorg");
