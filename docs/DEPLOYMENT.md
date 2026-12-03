# CI/CD and deployment

```
PR / push ──▶ GitHub Actions "ci" job ──▶ prettier · tsc · jest · ng build
                                              │ (push to main only)
                                              ▼
                       "deploy" job (environment: production)
                                              │ OIDC token, no stored keys
                                              ▼
                        AWS IAM DeployRole ──▶ s3 sync ──▶ S3 (private)
                                          └──▶ CloudFront invalidation
                                                      │
                     users ──HTTPS──▶ CloudFront ──OAC┘
```

- **Workflow:** [.github/workflows/ci-cd.yml](../.github/workflows/ci-cd.yml)
- **Infrastructure:** [infra/static-site.yaml](../infra/static-site.yaml) (CloudFormation)

Every pull request runs the `ci` job. Every push to `main` runs `ci` and then `deploy`.

## One-time setup

### 1. Push the repo to GitHub

The workflow deploys from `main`. If your local branch is still `master`, rename it first:

```bash
git branch -m master main
git remote add origin git@github.com:<org>/<repo>.git
git push -u origin main
```

### 2. Create the AWS infrastructure

You need the AWS CLI signed in to the target account with permission to create IAM, S3 and CloudFront resources.

Each AWS account can have only one GitHub OIDC provider. Check whether yours already has one:

```bash
aws iam list-open-id-connect-providers
# Contains "token.actions.githubusercontent.com"? → pass CreateOidcProvider=false below
```

Deploy the stack. Any region works, because CloudFront is global. `ap-south-1` (Mumbai) is shown here:

```bash
aws cloudformation deploy \
  --region ap-south-1 \
  --stack-name eshop-site \
  --template-file infra/static-site.yaml \
  --capabilities CAPABILITY_IAM \
  --parameter-overrides GitHubOrg=<org> GitHubRepo=<repo> CreateOidcProvider=true
```

The first deploy takes about 5 minutes while CloudFront provisions. Then print the outputs:

```bash
aws cloudformation describe-stacks --region ap-south-1 --stack-name eshop-site \
  --query 'Stacks[0].Outputs' --output table
```

### 3. Configure the GitHub environment

In the repo, go to **Settings → Environments → New environment** and name it `production`. It must match the `GitHubEnvironment` stack parameter, because the IAM role trusts only that environment. Add these **environment variables**. They are not secrets, since none of them is a credential:

| Variable                     | Value                                      |
| ---------------------------- | ------------------------------------------ |
| `AWS_REGION`                 | region you deployed to, e.g. `ap-south-1`  |
| `AWS_DEPLOY_ROLE_ARN`        | stack output `DeployRoleArn`               |
| `S3_BUCKET`                  | stack output `BucketName`                  |
| `CLOUDFRONT_DISTRIBUTION_ID` | stack output `DistributionId`              |
| `SITE_URL`                   | stack output `SiteUrl`                     |

Optional settings on the same page:

- **Required reviewers:** someone must approve each production deploy.
- **Deployment branches → Selected branches → `main`:** blocks deploys from other branches.

### 4. Protect `main`

Go to **Settings → Branches → Add rule** for `main`. Turn on **Require status checks to pass** and choose **Lint, test & build**. PRs then can't be merged while the `ci` job is failing.

### 5. Ship it

Push or merge to `main`, then watch **Actions → CI/CD**. When it finishes, the site is live at `SITE_URL`. You can also start a deploy manually with **Run workflow**, which uses `workflow_dispatch`.

## How the deploy works

1. Uploads hashed `*.js` / `*.css` / `media/*` with `Cache-Control: max-age=31536000, immutable`. Their names change on every build, so they can be cached for a year.
2. Uploads `index.html` and the other non-hashed files with `max-age=0, must-revalidate`, so browsers always check for a new version.
3. Deletes files from the bucket that are no longer in the build.
4. Invalidates `/*` in CloudFront. One wildcard counts as a single path, and the first 1,000 paths each month are free.

Doing steps 1 and 2 in that order means `index.html` never points at a file that hasn't been uploaded yet.

**Angular routes:** S3 has no `/cart` file. CloudFront turns S3's 403/404 into `/index.html` with a 200 status, so deep links and page refreshes work.

## Rolling back

The bucket keeps old versions of files for 30 days. The simplest rollback is to revert the bad commit on `main` and let the pipeline redeploy. Re-running an older successful workflow run also works, as long as its build is still within the 7-day retention period.

## Notes and limits

- If a user has the app open during a deploy, lazy-loaded routes can fail to load until they refresh, because step 3 removes the old chunk files. To avoid this, drop `--delete` and expire old files with an S3 lifecycle rule instead.
- The site uses the default `*.cloudfront.net` domain. A custom domain needs an ACM certificate in `us-east-1`, plus `Aliases` and `ViewerCertificate` added to the distribution.
- Deleting the stack keeps the S3 bucket (`DeletionPolicy: Retain`). Empty it and delete it yourself.
