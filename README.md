# OpsDesk: End-to-End DevOps Project

A complete CI/CD and GitOps pipeline that takes a MERN application from `git push` to AWS EKS, with security scanning, auto scaling, monitoring and email alerts.

The application is an incident management platform. This repository covers how it is built, tested, scanned, deployed and monitored.

## DevOps Tools

| Area | Tools |
|---|---|
| CI/CD | Jenkins (declarative pipeline and shared library) |
| GitOps | ArgoCD |
| Containers | Docker, Docker Compose, Docker Hub |
| Orchestration | Kubernetes on AWS EKS, Helm |
| Security and quality | Trivy, SonarQube |
| Monitoring and alerts | Prometheus, Grafana, Alertmanager |
| Cloud | AWS EC2, EKS, IAM |

## CI/CD Workflow

```mermaid
flowchart LR
    Push[git push] --> Jenkins[Jenkins: scan, test, build]
    Jenkins -->|push images| Hub[Docker Hub]
    Jenkins -->|update image tag| Git[values.yaml in Git]
    Git --> Argo[ArgoCD]
    Argo -->|sync| EKS[AWS EKS]
    Hub -->|pull images| EKS
```

| Stage | What happens |
|---|---|
| Trivy | Scans the code and dependencies, and fails on high or critical vulnerabilities that have a fix |
| Install, lint and test | Runs 130 automated tests for the backend and frontend |
| SonarQube | Analyses the code and checks the quality gate |
| Docker build and push | Builds both images and pushes them to Docker Hub, tagged with the Git commit |
| Helm: Update Image Tag | Writes the new tag to `helm/opsdesk/values.yaml` and commits it |
| Post actions | Cleans up and sends an email with the result |

If any stage fails, the pipeline stops and nothing is deployed. ArgoCD picks up the new tag from Git, so Jenkins never needs access to the cluster.

![Jenkins pipeline](docs/screenshots/jenkins-pipeline.png)

The shared functions are in [jenkins-shared-libraries](https://github.com/chinmaya-03/jenkins-shared-libraries).

### Code quality with SonarQube

![SonarQube](docs/screenshots/sonarqube.png)

## Kubernetes Architecture

```mermaid
flowchart LR
    User[Browser] -->|port 31000| FE[Frontend pods: nginx + React]
    FE -->|/api and /socket.io| BE[Backend pod: Express]
    BE --> DB[(MongoDB Atlas)]
    HPA[HPA: 2 to 5 pods] -.-> FE
```

- Only the frontend is reachable from outside, through a NodePort. nginx serves the React app and works as a reverse proxy for the backend, which stays private inside the cluster.
- The database address and JWT secret are stored in a Kubernetes Secret, never in Git.
- The backend runs as one pod, because Socket.IO keeps its connections in memory.

![Pods](docs/screenshots/pods.png)

## GitOps with ArgoCD

ArgoCD keeps the cluster the same as Git. New commits are deployed automatically, and manual changes in the cluster are reverted.

![ArgoCD](docs/screenshots/argocd.png)

## Auto Scaling

The Horizontal Pod Autoscaler adds frontend pods when CPU goes above 50%. During a load test with Apache Bench, it scaled from 2 to 5 pods in about 30 seconds.

![HPA scaling](docs/screenshots/hpa-scaling.png)

## Monitoring and Alerts

Prometheus collects the metrics and Grafana shows them. This is the load test in Grafana:

![Grafana](docs/screenshots/grafana.png)

If the frontend or backend has no running pods for 1 minute, Alertmanager sends an email:

<img src="docs/screenshots/alert-email.png" alt="Alert email" width="450">

## Project Structure

```
backend/       Express API
frontend/      React app and nginx config
helm/opsdesk/  Helm chart for the app
argocd/        ArgoCD application
monitoring/    Prometheus and Grafana settings, alert rule
kubernetes/    Namespace
Jenkinsfile    CI/CD pipeline
```

## Deploy to EKS

You need `aws`, `eksctl`, `kubectl` and `helm`.

**1. Create the cluster** (15 to 20 minutes)
```bash
eksctl create cluster --name opsdesk --region ap-south-1 --node-type c7i-flex.large --nodes 2 --node-volume-size 20 --vpc-nat-mode Disable --with-oidc
```
Add the external IPs of the nodes (`kubectl get nodes -o wide`) to the IP access list in MongoDB Atlas.

**2. Create the Secret.** Put `MONGO_URI` and `JWT_SECRET` in a file outside the repository, and delete it afterwards.
```bash
kubectl apply -f kubernetes/namespace.yaml
kubectl create secret generic opsdesk-secrets -n opsdesk --from-env-file=$HOME/opsdesk.env
```

**3. Install ArgoCD and deploy the app**
```bash
kubectl create namespace argocd
kubectl apply -n argocd --server-side -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml
kubectl apply -f argocd/application.yaml
```

**4. Install monitoring.** The script asks for a Gmail address and an app password for the alerts.
```bash
kubectl create namespace monitoring
bash monitoring/create-alert-secret.sh
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm install monitoring prometheus-community/kube-prometheus-stack -n monitoring -f monitoring/values.yaml
```

**5. Open the ports** in the security group of the nodes, for your own IP only: 31000 for the app and 32001 for Grafana.

**6. Delete the cluster when you are done,** because it costs money while it exists.
```bash
eksctl delete cluster --name opsdesk --region ap-south-1 --wait
```

## Run Locally with Docker

Create a `.env` file in the project root:
```
JWT_SECRET=any-long-random-string
```

Then start the app, the API and MongoDB:
```bash
docker compose up -d --build
```

Open http://localhost:8080 and register an account. To make it an admin:
```bash
docker compose exec backend node scripts/setUserRole.js --email someone@example.com --role admin
```

## The Application

![OpsDesk dashboard](docs/screenshots/dashboard.png)

Users report incidents, engineers work on them, and admins manage everything. OpsDesk also checks registered services and opens an incident automatically when one goes down.

- **Backend:** Node.js, Express 5, MongoDB Atlas, JWT, Socket.IO
- **Frontend:** React 19, Vite, Tailwind CSS 4
- **Tests:** Vitest, Supertest, React Testing Library
