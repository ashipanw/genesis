# Genesis Coaching Institute — AWS ECS Fargate Deployment Guide

Deploy the complete Genesis platform (Next.js frontend + Express backend) to
AWS ECS Fargate, with your existing RDS PostgreSQL already running.

---

## Architecture

```
                          Internet
                              │
                              ▼
                     ┌────────────────┐
                     │  Route 53 DNS  │
                     │  A-record →    │
                     │  ALB Alias     │
                     └───────┬────────┘
                             │
                             ▼
              ┌──────────────────────────────┐
              │  Application Load Balancer    │
              │                              │
              │  :80  → 301 redirect HTTPS   │
              │  :443 → ACM TLS termination  │
              │                              │
              │  Listener rules (in order):  │
              │  /api/*     → TG-backend     │
              │  /uploads/* → TG-backend     │
              │  /health    → TG-backend     │
              │  /*         → TG-frontend    │
              └──────────┬──────────┬────────┘
                         │          │
               TG-backend:4000  TG-frontend:3000
                         │          │
              ┌──────────▼──────────▼────────┐
              │   ECS Fargate Task (awsvpc)   │
              │                               │
              │  ┌────────────────────────┐   │
              │  │  backend container     │   │
              │  │  Express :4000         │   │◄── Secrets Manager
              │  │  (starts first)        │   │    (DB_PASSWORD,
              │  └──────────┬─────────────┘   │     JWT_SECRET, etc.)
              │             │                  │
              │  ┌──────────▼─────────────┐   │
              │  │  frontend container    │   │
              │  │  Next.js :3000         │   │
              │  │  (starts after backend │   │
              │  │   passes health check) │   │
              │  └────────────────────────┘   │
              └───────────────────────────────┘
                             │
                             ▼
              ┌──────────────────────────────┐
              │  AWS RDS PostgreSQL 16       │
              │  (already running)           │
              └──────────────────────────────┘
```

**Key design decisions:**
- **Single task definition, two containers** — simplest deployment model; both
  containers share a network namespace (same ENI), so the frontend can call the
  backend at `localhost:4000` for server-side rendering.
- **Two target groups on one ALB** — routes `/api/*` to port 4000 and `/*` to
  port 3000 using listener rules.
- **`dependsOn: HEALTHY`** — the frontend container only starts after the backend
  passes its health check, preventing a race condition on cold start.
- **NEXT_PUBLIC_* baked at build time** — these env vars are inlined into the
  JS bundle during `docker build`. Setting them as ECS environment variables has
  no effect. `scripts/deploy.sh` handles this correctly via `--build-arg`.

---

## Prerequisites

| Tool | Check |
|---|---|
| AWS CLI v2 | `aws --version` |
| Docker v24+ | `docker --version` |
| Configured AWS profile | `aws sts get-caller-identity` |

Set your constants (paste these into your shell before running any command below):

```bash
export ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
export REGION="ap-south-1"                         # change to your region
export DOMAIN="www.genesiscoaching.example"        # your actual domain
export CLUSTER="genesis-cluster"
export SERVICE="genesis-service"
export DB_HOST="genesis-db.xxxxxxxxxx.ap-south-1.rds.amazonaws.com"  # your RDS endpoint
```

---

## Step 1 — Environment variables: what goes where

Before touching AWS, understand the two categories of configuration:

### Non-sensitive — ECS task definition `environment` block

These are plain-text values visible in the task definition JSON.

| Variable | Value | Container |
|---|---|---|
| `PORT` | `4000` | backend |
| `NODE_ENV` | `production` | backend |
| `DB_HOST` | Your RDS endpoint | backend |
| `DB_PORT` | `5432` | backend |
| `DB_NAME` | `genesis_db` | backend |
| `DB_USER` | `genesis` | backend |
| `JWT_EXPIRES_IN` | `7d` | backend |
| `CORS_ORIGIN` | `https://www.genesiscoaching.example` | backend |
| `FRONTEND_URL` | `https://www.genesiscoaching.example` | backend |
| `SMTP_PORT` | `587` | backend |
| `SMTP_SECURE` | `false` | backend |
| `EMAIL_FROM` | `Genesis <no-reply@genesiscoaching.example>` | backend |
| `UPLOAD_PUBLIC_URL` | `https://www.genesiscoaching.example/uploads` | backend |
| `NODE_ENV` | `production` | frontend |
| `PORT` | `3000` | frontend |
| `HOSTNAME` | `0.0.0.0` | frontend |

### Sensitive — AWS Secrets Manager (injected at task startup)

Never put these in the task definition JSON directly.

| Secret key | Description |
|---|---|
| `DB_PASSWORD` | RDS master password |
| `JWT_SECRET` | JWT signing key (`openssl rand -hex 64`) |
| `SMTP_HOST` | SMTP server hostname (or blank for dry-run) |
| `SMTP_USER` | SMTP username |
| `SMTP_PASSWORD` | SMTP password |
| `STRIPE_SECRET_KEY` | Stripe secret key (`sk_live_...` or `sk_test_...`) |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret |

### Build-time only — Docker `--build-arg` (NOT ECS environment variables)

| Variable | Value | Why build-time only |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `https://www.genesiscoaching.example/api` | Next.js inlines this into client JS at `npm run build` — cannot be changed after the image is built |
| `NEXT_PUBLIC_SITE_URL` | `https://www.genesiscoaching.example` | Same reason |

> **If you set NEXT_PUBLIC_* as ECS environment variables, they will be silently
> ignored by the already-built Next.js image.** The `deploy.sh` script handles
> this correctly.

---

## Step 2 — Create ECR repositories

```bash
aws ecr create-repository \
  --repository-name genesis-backend \
  --region "${REGION}" \
  --image-scanning-configuration scanOnPush=true \
  --encryption-configuration encryptionType=AES256

aws ecr create-repository \
  --repository-name genesis-frontend \
  --region "${REGION}" \
  --image-scanning-configuration scanOnPush=true \
  --encryption-configuration encryptionType=AES256

echo "Backend:  ${ACCOUNT_ID}.dkr.ecr.${REGION}.amazonaws.com/genesis-backend"
echo "Frontend: ${ACCOUNT_ID}.dkr.ecr.${REGION}.amazonaws.com/genesis-frontend"
```

---

## Step 3 — Store secrets in AWS Secrets Manager

Create **one JSON secret per environment** (all keys in a single secret object,
referenced individually in the task definition):

```bash
aws secretsmanager create-secret \
  --name "genesis/production" \
  --description "Genesis production application secrets" \
  --secret-string "$(cat <<EOF
{
  "DB_PASSWORD":           "your-rds-password-here",
  "JWT_SECRET":            "$(openssl rand -hex 64)",
  "SMTP_HOST":             "email-smtp.${REGION}.amazonaws.com",
  "SMTP_USER":             "your-ses-smtp-user",
  "SMTP_PASSWORD":         "your-ses-smtp-password",
  "STRIPE_SECRET_KEY":     "sk_live_xxxxxxxxxxxxxxxxx",
  "STRIPE_WEBHOOK_SECRET": "whsec_xxxxxxxxxxxxxxxxx"
}
EOF
)" \
  --region "${REGION}"
```

Note the ARN returned — you'll see it referenced in the task definition as:
```
arn:aws:secretsmanager:REGION:ACCOUNT_ID:secret:genesis/production:KEY_NAME::
```

To update a single secret value later:
```bash
aws secretsmanager put-secret-value \
  --secret-id "genesis/production" \
  --secret-string "$(aws secretsmanager get-secret-value \
      --secret-id genesis/production \
      --query SecretString --output text \
    | python3 -c "import json,sys; d=json.load(sys.stdin); d['JWT_SECRET']='new-value'; print(json.dumps(d))")" \
  --region "${REGION}"
```

---

## Step 4 — Create IAM roles

The task needs two roles:
- **Execution role**: allows ECS to pull images from ECR, write logs to CloudWatch, and read secrets from Secrets Manager.
- **Task role**: what your running application code is allowed to do (SES, S3).

```bash
# ── Execution Role ─────────────────────────────────────────────────────────
aws iam create-role \
  --role-name genesis-ecs-execution-role \
  --assume-role-policy-document file://ecs/iam/ecs-trust-policy.json

# Attach the AWS-managed base policy
aws iam attach-role-policy \
  --role-name genesis-ecs-execution-role \
  --policy-arn arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy

# Attach the custom policy (ECR + CloudWatch + Secrets Manager)
aws iam put-role-policy \
  --role-name genesis-ecs-execution-role \
  --policy-name GenesisECSExecutionPolicy \
  --policy-document file://ecs/iam/execution-role-policy.json

echo "Execution role ARN:"
aws iam get-role --role-name genesis-ecs-execution-role \
  --query 'Role.Arn' --output text

# ── Task Role ───────────────────────────────────────────────────────────────
aws iam create-role \
  --role-name genesis-ecs-task-role \
  --assume-role-policy-document file://ecs/iam/ecs-trust-policy.json

aws iam put-role-policy \
  --role-name genesis-ecs-task-role \
  --policy-name GenesisECSTaskPolicy \
  --policy-document file://ecs/iam/task-role-policy.json

echo "Task role ARN:"
aws iam get-role --role-name genesis-ecs-task-role \
  --query 'Role.Arn' --output text
```

---

## Step 5 — Create CloudWatch log groups

ECS streams container logs to CloudWatch. Create the groups before the first
deployment (or set `awslogs-create-group: true` in the task definition — already done).

```bash
aws logs create-log-group \
  --log-group-name /ecs/genesis-backend \
  --region "${REGION}"

aws logs create-log-group \
  --log-group-name /ecs/genesis-frontend \
  --region "${REGION}"

# 30-day retention (adjust to your cost tolerance)
aws logs put-retention-policy \
  --log-group-name /ecs/genesis-backend \
  --retention-in-days 30 \
  --region "${REGION}"

aws logs put-retention-policy \
  --log-group-name /ecs/genesis-frontend \
  --retention-in-days 30 \
  --region "${REGION}"
```

---

## Step 6 — Update the task definition file

Open `ecs/task-definitions/genesis-app.json` and replace every placeholder:

```bash
# 1. Your actual RDS endpoint
sed -i "s|genesis-db.xxxxxxxxxx.ap-south-1.rds.amazonaws.com|${DB_HOST}|g" \
  ecs/task-definitions/genesis-app.json

# 2. Account ID and region
sed -i "s|ACCOUNT_ID|${ACCOUNT_ID}|g" ecs/task-definitions/genesis-app.json
sed -i "s|REGION|${REGION}|g"         ecs/task-definitions/genesis-app.json

# 3. Your domain
sed -i "s|www.genesiscoaching.example|${DOMAIN}|g" \
  ecs/task-definitions/genesis-app.json

# 4. Update Secrets Manager ARNs to match your secret's actual ARN
# (AWS appends a 6-char suffix to the secret ARN — get the real ARN first)
SECRET_ARN=$(aws secretsmanager describe-secret \
  --secret-id genesis/production \
  --query 'ARN' --output text --region "${REGION}")
echo "Secret ARN: ${SECRET_ARN}"

# The task definition references the ARN with :KEY_NAME:: at the end — this
# tells ECS to extract just that JSON key from the secret blob.
# The format is: arn:...:secret-name-SUFFIX:JSON_KEY::
# Update the ARN prefix in the task definition:
SECRET_ARN_PREFIX=$(echo "${SECRET_ARN}" | sed 's|-[A-Za-z0-9]*$||')
echo "Secret ARN prefix: ${SECRET_ARN_PREFIX}"
sed -i "s|arn:aws:secretsmanager:REGION:ACCOUNT_ID:secret:genesis/production|${SECRET_ARN_PREFIX}|g" \
  ecs/task-definitions/genesis-app.json
```

Verify the result looks correct:
```bash
cat ecs/task-definitions/genesis-app.json | python3 -m json.tool | head -60
```

---

## Step 7 — Create the ECS Cluster

```bash
aws ecs create-cluster \
  --cluster-name "${CLUSTER}" \
  --capacity-providers FARGATE FARGATE_SPOT \
  --default-capacity-provider-strategy \
    capacityProvider=FARGATE,weight=1 \
    capacityProvider=FARGATE_SPOT,weight=0 \
  --settings name=containerInsights,value=enabled \
  --region "${REGION}"
```

---

## Step 8 — Create Security Groups

You need two security groups:
- **ALB security group**: allows inbound 80/443 from the internet
- **ECS task security group**: allows inbound on 3000/4000 **only from the ALB SG**, and outbound to RDS on 5432

```bash
VPC_ID=$(aws ec2 describe-vpcs \
  --filters "Name=isDefault,Values=true" \
  --query 'Vpcs[0].VpcId' --output text --region "${REGION}")
# If using a custom VPC, replace with:
# VPC_ID=vpc-xxxxxxxxxxxxxxxxx

echo "VPC ID: ${VPC_ID}"

# ── ALB Security Group ──────────────────────────────────────────────────────
ALB_SG=$(aws ec2 create-security-group \
  --group-name genesis-alb-sg \
  --description "Genesis ALB — allow 80/443 from internet" \
  --vpc-id "${VPC_ID}" \
  --region "${REGION}" \
  --query 'GroupId' --output text)

aws ec2 authorize-security-group-ingress --group-id "${ALB_SG}" --region "${REGION}" \
  --ip-permissions \
    IpProtocol=tcp,FromPort=80,ToPort=80,IpRanges='[{CidrIp=0.0.0.0/0}]' \
    IpProtocol=tcp,FromPort=443,ToPort=443,IpRanges='[{CidrIp=0.0.0.0/0}]'

# IPv6 (optional but recommended)
aws ec2 authorize-security-group-ingress --group-id "${ALB_SG}" --region "${REGION}" \
  --ip-permissions \
    IpProtocol=tcp,FromPort=80,ToPort=80,Ipv6Ranges='[{CidrIpv6=::/0}]' \
    IpProtocol=tcp,FromPort=443,ToPort=443,Ipv6Ranges='[{CidrIpv6=::/0}]'

echo "ALB SG: ${ALB_SG}"

# ── ECS Task Security Group ─────────────────────────────────────────────────
ECS_SG=$(aws ec2 create-security-group \
  --group-name genesis-ecs-sg \
  --description "Genesis ECS tasks — allow from ALB only" \
  --vpc-id "${VPC_ID}" \
  --region "${REGION}" \
  --query 'GroupId' --output text)

# Allow frontend port 3000 from ALB SG only
aws ec2 authorize-security-group-ingress --group-id "${ECS_SG}" --region "${REGION}" \
  --ip-permissions \
    "IpProtocol=tcp,FromPort=3000,ToPort=3000,UserIdGroupPairs=[{GroupId=${ALB_SG}}]"

# Allow backend port 4000 from ALB SG only
aws ec2 authorize-security-group-ingress --group-id "${ECS_SG}" --region "${REGION}" \
  --ip-permissions \
    "IpProtocol=tcp,FromPort=4000,ToPort=4000,UserIdGroupPairs=[{GroupId=${ALB_SG}}]"

# Outbound: allow all (ECS tasks need to reach RDS, Secrets Manager, ECR)
# Note: ECR and Secrets Manager can also be accessed via VPC endpoints (recommended)
aws ec2 authorize-security-group-egress --group-id "${ECS_SG}" --region "${REGION}" \
  --ip-permissions \
    IpProtocol=-1,IpRanges='[{CidrIp=0.0.0.0/0}]'

echo "ECS SG: ${ECS_SG}"

# ── Allow ECS tasks to reach RDS ─────────────────────────────────────────────
# Get your RDS security group ID from the console or:
RDS_SG="sg-xxxxxxxxxxxxxxxxx"    # ← replace with your RDS security group ID

aws ec2 authorize-security-group-ingress --group-id "${RDS_SG}" --region "${REGION}" \
  --ip-permissions \
    "IpProtocol=tcp,FromPort=5432,ToPort=5432,UserIdGroupPairs=[{GroupId=${ECS_SG},Description=ECS tasks}]"

echo "RDS SG updated to allow ECS tasks on port 5432"
```

---

## Step 9 — Create the Application Load Balancer

### 9.1 Get public subnet IDs

```bash
# List subnets in your VPC
aws ec2 describe-subnets \
  --filters "Name=vpc-id,Values=${VPC_ID}" \
  --query 'Subnets[*].{ID:SubnetId,AZ:AvailabilityZone,Public:MapPublicIpOnLaunch,CIDR:CidrBlock}' \
  --output table \
  --region "${REGION}"

# Pick two or more PUBLIC subnets (different AZs) for the ALB
SUBNET_1="subnet-xxxxxxxxxxxxxxxxx"   # ← replace
SUBNET_2="subnet-yyyyyyyyyyyyyyyyy"   # ← replace (different AZ)
```

### 9.2 Create the ALB

```bash
ALB_ARN=$(aws elbv2 create-load-balancer \
  --name genesis-alb \
  --subnets "${SUBNET_1}" "${SUBNET_2}" \
  --security-groups "${ALB_SG}" \
  --scheme internet-facing \
  --type application \
  --ip-address-type ipv4 \
  --tags Key=Project,Value=Genesis Key=Environment,Value=production \
  --region "${REGION}" \
  --query 'LoadBalancers[0].LoadBalancerArn' \
  --output text)

echo "ALB ARN: ${ALB_ARN}"

ALB_DNS=$(aws elbv2 describe-load-balancers \
  --load-balancer-arns "${ALB_ARN}" \
  --query 'LoadBalancers[0].DNSName' \
  --output text --region "${REGION}")

echo "ALB DNS: ${ALB_DNS}"
# ← Save this — you'll need it for Route 53
```

### 9.3 Create Target Groups

Both target groups use **IP mode** (required for Fargate awsvpc networking):

```bash
# Target group for the backend (Express :4000)
TG_BACKEND=$(aws elbv2 create-target-group \
  --name genesis-tg-backend \
  --protocol HTTP \
  --port 4000 \
  --vpc-id "${VPC_ID}" \
  --target-type ip \
  --health-check-protocol HTTP \
  --health-check-path /health \
  --health-check-interval-seconds 15 \
  --health-check-timeout-seconds 5 \
  --healthy-threshold-count 2 \
  --unhealthy-threshold-count 3 \
  --matcher HttpCode=200 \
  --region "${REGION}" \
  --query 'TargetGroups[0].TargetGroupArn' \
  --output text)

echo "Backend TG: ${TG_BACKEND}"

# Target group for the frontend (Next.js :3000)
TG_FRONTEND=$(aws elbv2 create-target-group \
  --name genesis-tg-frontend \
  --protocol HTTP \
  --port 3000 \
  --vpc-id "${VPC_ID}" \
  --target-type ip \
  --health-check-protocol HTTP \
  --health-check-path / \
  --health-check-interval-seconds 15 \
  --health-check-timeout-seconds 10 \
  --healthy-threshold-count 2 \
  --unhealthy-threshold-count 3 \
  --matcher HttpCode=200-404 \
  --region "${REGION}" \
  --query 'TargetGroups[0].TargetGroupArn' \
  --output text)

echo "Frontend TG: ${TG_FRONTEND}"

# Tune deregistration delay (30s matches pod terminationGracePeriodSeconds)
aws elbv2 modify-target-group-attributes \
  --target-group-arn "${TG_BACKEND}" \
  --attributes Key=deregistration_delay.timeout_seconds,Value=30 \
  --region "${REGION}"

aws elbv2 modify-target-group-attributes \
  --target-group-arn "${TG_FRONTEND}" \
  --attributes Key=deregistration_delay.timeout_seconds,Value=30 \
  --region "${REGION}"
```

### 9.4 Create Listeners and Routing Rules

```bash
# Get your ACM certificate ARN (run after requesting cert in Step 11)
CERT_ARN="arn:aws:acm:${REGION}:${ACCOUNT_ID}:certificate/xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"

# ── HTTP listener: redirect everything to HTTPS ───────────────────────────
HTTP_LISTENER=$(aws elbv2 create-listener \
  --load-balancer-arn "${ALB_ARN}" \
  --protocol HTTP \
  --port 80 \
  --default-actions \
    Type=redirect,RedirectConfig="{Protocol=HTTPS,Port=443,StatusCode=HTTP_301}" \
  --region "${REGION}" \
  --query 'Listeners[0].ListenerArn' \
  --output text)

echo "HTTP listener: ${HTTP_LISTENER}"

# ── HTTPS listener: default action forwards to frontend ──────────────────
HTTPS_LISTENER=$(aws elbv2 create-listener \
  --load-balancer-arn "${ALB_ARN}" \
  --protocol HTTPS \
  --port 443 \
  --certificates CertificateArn="${CERT_ARN}" \
  --ssl-policy ELBSecurityPolicy-TLS13-1-2-2021-06 \
  --default-actions \
    Type=forward,TargetGroupArn="${TG_FRONTEND}" \
  --region "${REGION}" \
  --query 'Listeners[0].ListenerArn' \
  --output text)

echo "HTTPS listener: ${HTTPS_LISTENER}"

# ── Path-based rules: /api/* and /uploads/* and /health → backend ────────
# Rules are evaluated in priority order (lower number = higher priority)
# Default action (priority 50000) catches /* → frontend

aws elbv2 create-rule \
  --listener-arn "${HTTPS_LISTENER}" \
  --priority 10 \
  --conditions Field=path-pattern,Values='/api/*' \
  --actions Type=forward,TargetGroupArn="${TG_BACKEND}" \
  --region "${REGION}"

aws elbv2 create-rule \
  --listener-arn "${HTTPS_LISTENER}" \
  --priority 20 \
  --conditions Field=path-pattern,Values='/uploads/*' \
  --actions Type=forward,TargetGroupArn="${TG_BACKEND}" \
  --region "${REGION}"

aws elbv2 create-rule \
  --listener-arn "${HTTPS_LISTENER}" \
  --priority 30 \
  --conditions Field=path-pattern,Values='/health' \
  --actions Type=forward,TargetGroupArn="${TG_BACKEND}" \
  --region "${REGION}"

echo "Listener rules created"
```

---

## Step 10 — Register Task Definition and Create ECS Service

### 10.1 Register task definition

```bash
NEW_TASK_DEF=$(aws ecs register-task-definition \
  --cli-input-json file://ecs/task-definitions/genesis-app.json \
  --region "${REGION}" \
  --query 'taskDefinition.taskDefinitionArn' \
  --output text)

echo "Task definition: ${NEW_TASK_DEF}"
```

### 10.2 Get private subnet IDs for ECS tasks

```bash
# ECS tasks should run in PRIVATE subnets (they reach the internet via NAT Gateway)
PRIVATE_SUBNET_1="subnet-aaaaaaaaaaaaaaaa"   # ← replace with your private subnet IDs
PRIVATE_SUBNET_2="subnet-bbbbbbbbbbbbbbbb"   # ← different AZ
```

> **Why private subnets?** ECS Fargate tasks with `assignPublicIp=DISABLED` run
> in private subnets and route outbound traffic through a NAT Gateway. This means
> your containers are never directly reachable from the internet — all traffic
> goes through the ALB. If your VPC has no NAT Gateway, use
> `assignPublicIp=ENABLED` in public subnets and update the ECS SG accordingly
> (but this exposes the container ENI to the internet on non-ALB ports — less secure).

### 10.3 Create ECS service

```bash
aws ecs create-service \
  --cluster "${CLUSTER}" \
  --service-name "${SERVICE}" \
  --task-definition "${NEW_TASK_DEF}" \
  --desired-count 2 \
  --launch-type FARGATE \
  --platform-version LATEST \
  --network-configuration "awsvpcConfiguration={
    subnets=[${PRIVATE_SUBNET_1},${PRIVATE_SUBNET_2}],
    securityGroups=[${ECS_SG}],
    assignPublicIp=DISABLED
  }" \
  --load-balancers \
    "targetGroupArn=${TG_BACKEND},containerName=backend,containerPort=4000" \
    "targetGroupArn=${TG_FRONTEND},containerName=frontend,containerPort=3000" \
  --health-check-grace-period-seconds 120 \
  --deployment-configuration \
    "maximumPercent=200,minimumHealthyPercent=100,deploymentCircuitBreaker={enable=true,rollback=true}" \
  --enable-execute-command \
  --tags key=Project,value=Genesis key=Environment,value=production \
  --region "${REGION}"
```

> `--deployment-configuration ... deploymentCircuitBreaker={enable=true,rollback=true}`
> automatically rolls back to the previous task definition if the new deployment
> fails to reach a steady state — critical safety net for production.
>
> `--enable-execute-command` allows `aws ecs execute-command` for debugging
> (equivalent to `kubectl exec`).

### 10.4 Wait for the service to stabilise

```bash
echo "Waiting for service to stabilise (this takes 2–5 minutes)..."
aws ecs wait services-stable \
  --cluster "${CLUSTER}" \
  --services "${SERVICE}" \
  --region "${REGION}"

# Check running tasks
aws ecs describe-services \
  --cluster "${CLUSTER}" \
  --services "${SERVICE}" \
  --region "${REGION}" \
  --query 'services[0].{Status:status,Desired:desiredCount,Running:runningCount,Pending:pendingCount,TaskDef:taskDefinition}' \
  --output table
```

---

## Step 11 — Database Migration

Run migrations as a one-off task **before** the service starts taking production traffic:

```bash
# Run migrations (uses the same backend image, overrides the container command)
SUBNET_ID="${PRIVATE_SUBNET_1}"
SECURITY_GROUP_ID="${ECS_SG}"
CLUSTER="${CLUSTER}" REGION="${REGION}" \
  ./ecs/scripts/migrate.sh
```

The script runs all three phases:
- Phase 1: Core schema + seed data
- Phase 2: Tests, payments, notification_log tables
- Phase 3: Current affairs, toppers, resources, events tables

View migration logs:
```bash
aws logs tail /ecs/genesis-backend \
  --filter-pattern "migration\|Phase\|Done\|Error" \
  --region "${REGION}" \
  --follow
```

---

## Step 12 — ACM Certificate and Route 53 DNS

### 12.1 Request an ACM certificate

```bash
CERT_ARN=$(aws acm request-certificate \
  --domain-name "${DOMAIN}" \
  --subject-alternative-names "*.genesiscoaching.example" "genesiscoaching.example" \
  --validation-method DNS \
  --region "${REGION}" \
  --query 'CertificateArn' \
  --output text)

echo "Certificate ARN: ${CERT_ARN}"
```

Follow the DNS validation prompts in the ACM console, or add the CNAME records
to Route 53 automatically:

```bash
# Get the validation CNAME record details
aws acm describe-certificate \
  --certificate-arn "${CERT_ARN}" \
  --region "${REGION}" \
  --query 'Certificate.DomainValidationOptions[*].{Domain:DomainName,Name:ResourceRecord.Name,Value:ResourceRecord.Value}' \
  --output table
```

### 12.2 Create Route 53 A-record pointing at the ALB

```bash
# Get your Route 53 hosted zone ID
HOSTED_ZONE_ID=$(aws route53 list-hosted-zones-by-name \
  --dns-name "genesiscoaching.example" \
  --query 'HostedZones[0].Id' \
  --output text | sed 's|/hostedzone/||')

# Get the ALB hosted zone ID (region-specific — see AWS docs)
# ap-south-1 = Z11RGJOFQNVJUP
ALB_HOSTED_ZONE="Z11RGJOFQNVJUP"

aws route53 change-resource-record-sets \
  --hosted-zone-id "${HOSTED_ZONE_ID}" \
  --change-batch "$(cat <<EOF
{
  "Changes": [
    {
      "Action": "UPSERT",
      "ResourceRecordSet": {
        "Name": "${DOMAIN}",
        "Type": "A",
        "AliasTarget": {
          "HostedZoneId": "${ALB_HOSTED_ZONE}",
          "DNSName": "${ALB_DNS}",
          "EvaluateTargetHealth": true
        }
      }
    }
  ]
}
EOF
)"

echo "DNS record created. Propagation takes 1-60 seconds with Route 53."
```

---

## Step 13 — Build and Push Images

Now build both Docker images with the correct `NEXT_PUBLIC_*` build args:

```bash
chmod +x ecs/scripts/deploy.sh ecs/scripts/migrate.sh ecs/scripts/rollback.sh

# Full deploy: build → push → register task def → update service
ACCOUNT_ID="${ACCOUNT_ID}" \
REGION="${REGION}" \
DOMAIN="${DOMAIN}" \
CLUSTER="${CLUSTER}" \
SERVICE="${SERVICE}" \
  ./ecs/scripts/deploy.sh
```

Or build manually:

```bash
ECR="${ACCOUNT_ID}.dkr.ecr.${REGION}.amazonaws.com"

# ECR login
aws ecr get-login-password --region "${REGION}" \
  | docker login --username AWS --password-stdin "${ECR}"

# Backend
docker build --platform linux/amd64 \
  -t "${ECR}/genesis-backend:latest" \
  -f backend/Dockerfile backend/
docker push "${ECR}/genesis-backend:latest"

# Frontend — NEXT_PUBLIC_* MUST be build-args, not runtime env vars
docker build --platform linux/amd64 \
  --build-arg "NEXT_PUBLIC_API_URL=https://${DOMAIN}/api" \
  --build-arg "NEXT_PUBLIC_SITE_URL=https://${DOMAIN}" \
  -t "${ECR}/genesis-frontend:latest" \
  -f frontend/Dockerfile frontend/
docker push "${ECR}/genesis-frontend:latest"
```

---

## Step 14 — Verify the Deployment

```bash
# 1. Service is stable
aws ecs describe-services \
  --cluster "${CLUSTER}" --services "${SERVICE}" \
  --region "${REGION}" \
  --query 'services[0].{Status:status,Running:runningCount,Desired:desiredCount}' \
  --output table

# 2. Backend health check
curl -v https://${DOMAIN}/health

# 3. API responding
curl https://${DOMAIN}/api/courses

# 4. Frontend loading
curl -I https://${DOMAIN}/

# 5. ALB target health (both targets should show "healthy")
aws elbv2 describe-target-health \
  --target-group-arn "${TG_BACKEND}" \
  --region "${REGION}"

aws elbv2 describe-target-health \
  --target-group-arn "${TG_FRONTEND}" \
  --region "${REGION}"

# 6. Live logs
aws logs tail /ecs/genesis-backend  --follow --region "${REGION}"
aws logs tail /ecs/genesis-frontend --follow --region "${REGION}"
```

---

## Ongoing Operations

### Deploy a new version

```bash
ACCOUNT_ID="${ACCOUNT_ID}" REGION="${REGION}" DOMAIN="${DOMAIN}" \
CLUSTER="${CLUSTER}" SERVICE="${SERVICE}" \
  ./ecs/scripts/deploy.sh
```

### Roll back

```bash
# Rolls back to the previous task definition revision
ACCOUNT_ID="${ACCOUNT_ID}" REGION="${REGION}" \
CLUSTER="${CLUSTER}" SERVICE="${SERVICE}" \
  ./ecs/scripts/rollback.sh

# Roll back to a specific revision
REVISION=5 ./ecs/scripts/rollback.sh
```

### Shell into a running container

```bash
# List running tasks
TASK_ARN=$(aws ecs list-tasks \
  --cluster "${CLUSTER}" \
  --service-name "${SERVICE}" \
  --region "${REGION}" \
  --query 'taskArns[0]' --output text)

# Shell into backend
aws ecs execute-command \
  --cluster "${CLUSTER}" \
  --task "${TASK_ARN}" \
  --container backend \
  --interactive \
  --command "/bin/sh" \
  --region "${REGION}"
```

> Requires `--enable-execute-command` on the service (already set above) and
> the SSM Session Manager plugin installed locally.

### Scale manually

```bash
aws ecs update-service \
  --cluster "${CLUSTER}" \
  --service "${SERVICE}" \
  --desired-count 4 \
  --region "${REGION}"
```

### Add Auto Scaling

```bash
aws application-autoscaling register-scalable-target \
  --service-namespace ecs \
  --resource-id "service/${CLUSTER}/${SERVICE}" \
  --scalable-dimension ecs:service:DesiredCount \
  --min-capacity 2 \
  --max-capacity 10 \
  --region "${REGION}"

aws application-autoscaling put-scaling-policy \
  --service-namespace ecs \
  --resource-id "service/${CLUSTER}/${SERVICE}" \
  --scalable-dimension ecs:service:DesiredCount \
  --policy-name genesis-cpu-scaling \
  --policy-type TargetTrackingScaling \
  --target-tracking-scaling-policy-configuration '{
    "TargetValue": 65.0,
    "PredefinedMetricSpecification": {
      "PredefinedMetricType": "ECSServiceAverageCPUUtilization"
    },
    "ScaleInCooldown": 300,
    "ScaleOutCooldown": 30
  }' \
  --region "${REGION}"
```

---

## Troubleshooting

| Symptom | Diagnosis | Fix |
|---|---|---|
| Tasks stop after start | `aws ecs describe-tasks --cluster C --tasks TASK_ARN` → check `stoppedReason` and `containers[].reason` | Usually a missing env var, DB unreachable, or bad secret ARN |
| Frontend unhealthy in TG | ALB health check fails on `/` returning non-2xx | Frontend hasn't started yet (waiting for backend HEALTHY); increase `health-check-grace-period-seconds` |
| Backend unhealthy in TG | `/health` returns non-200 or times out | DB connection failing — check `DB_HOST`, RDS SG allows ECS SG on 5432 |
| `CannotPullContainerError` | ECR pull fails | Execution role missing `ecr:GetAuthorizationToken`, or VPC has no route to ECR (add VPC endpoint or NAT gateway) |
| `ResourceInitializationError: unable to pull secrets` | Secrets Manager unreachable | Execution role missing `secretsmanager:GetSecretValue`, or no internet/endpoint from the private subnet |
| 502 Bad Gateway | ALB gets a bad response or connection refused | Check TG health — task is likely still starting; wait or increase health check grace period |
| `NEXT_PUBLIC_API_URL` pointing at localhost | Frontend built without `--build-arg` | Rebuild the frontend image with the correct `--build-arg NEXT_PUBLIC_API_URL=...` |
| `execute-command` fails | `SessionManagerPlugin` not installed | Install from https://docs.aws.amazon.com/systems-manager/latest/userguide/session-manager-working-with-install-plugin.html |
| High latency on first request | Frontend container cold start | Normal for Fargate — first request after deploy compiles pages; add a warm-up step or use minimum 2 desired tasks |
