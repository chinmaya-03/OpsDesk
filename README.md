# OpsDesk

Cloud-native ITSM & incident management platform built with the MERN stack, deployed to AWS EKS with a Jenkins and ArgoCD pipeline.

![OpsDesk dashboard](docs/screenshots/dashboard.png)

## Features
- **Incidents:** report, assign, work, resolve, close and reopen incidents, with comments and a role-based workflow
- **Roles:** users report incidents, engineers work on them, admins manage everything
- **Service monitoring:** OpsDesk checks registered services on a timer and opens a P1 incident automatically when one goes down
- **Live updates:** Socket.IO pushes new incidents, assignments and service outages to the browser instantly
- **Dashboard:** headline numbers, charts by priority and by day, recent incidents and service health
- **Security:** JWT auth, bcrypt passwords, rate-limited login, helmet headers, restricted CORS

## Tech Stack
- **Backend:** Node.js, Express 5, MongoDB (Atlas), Mongoose, JWT, Socket.IO
- **Frontend:** React 19, Vite, Tailwind CSS 4, React Router, Axios, Recharts, Socket.IO client
- **Testing:** Vitest, Supertest, React Testing Library
- **CI/CD:** Jenkins with a shared library, Trivy, SonarQube, Docker Hub, ArgoCD
- **Infrastructure:** Docker, AWS EC2, AWS EKS, Helm
- **Monitoring:** Prometheus, Grafana, Alertmanager

## How a change reaches production

```mermaid
flowchart LR
    Push[git push] --> Jenkins[Jenkins: scan, test, build]
    Jenkins -->|push images| Hub[Docker Hub]
    Jenkins -->|update image tag| Git[values.yaml in Git]
    Git --> Argo[ArgoCD]
    Argo -->|sync| EKS[AWS EKS]
    Hub -->|pull images| EKS
```

1. Jenkins checks GitHub every 5 minutes and builds new commits.
2. If every check passes, it pushes the images to Docker Hub. The tag is the short Git commit hash.
3. It writes the new tag to `helm/opsdesk/values.yaml` and commits it.
4. ArgoCD sees that commit and updates the cluster.

Jenkins sends an email after every build. It never needs access to the cluster, because ArgoCD pulls the changes from Git.

![Jenkins pipeline](docs/screenshots/jenkins-pipeline.png)

The second build was made to fail on purpose. When a stage fails, the later stages are skipped, so no image is pushed and nothing is deployed.

![SonarQube](docs/screenshots/sonarqube.png)

## Architecture on Kubernetes

```mermaid
flowchart LR
    User[Browser] -->|port 31000| FE[Frontend pods: nginx + React]
    FE -->|/api and /socket.io| BE[Backend pod: Express]
    BE --> DB[(MongoDB Atlas)]
    HPA[HPA: 2 to 5 pods] -.-> FE
```

- Only the frontend is reachable from outside (NodePort). nginx serves the React app and forwards API calls to the backend, which stays private inside the cluster.
- The frontend scales from 2 to 5 pods when CPU goes above 50%.
- The backend runs as one pod, because Socket.IO keeps its connections in memory. Running more would need a shared adapter such as Redis.
- The database address and JWT secret are in a Kubernetes Secret, never in Git.

### GitOps with ArgoCD
ArgoCD keeps the cluster the same as Git. If someone deletes or changes something by hand, ArgoCD puts it back.

![ArgoCD](docs/screenshots/argocd.png)

### Auto scaling
During a load test with Apache Bench, the frontend scaled from 2 to 5 pods in about 30 seconds.

![HPA scaling](docs/screenshots/hpa-scaling.png)

### Monitoring and alerts
Grafana shows the same load test. The new pods appear as the CPU rises.

![Grafana](docs/screenshots/grafana.png)

If the frontend or backend has no running pods for 1 minute, Alertmanager sends an email.

<img src="docs/screenshots/alert-email.png" alt="Alert email" width="450">

<details>
<summary>All pods running in the cluster</summary>

![Pods](docs/screenshots/pods.png)

</details>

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

The pipeline uses functions from [jenkins-shared-libraries](https://github.com/chinmaya-03/jenkins-shared-libraries).

## Run with Docker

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

## Run without Docker

You need Node.js 22.9+ and a MongoDB connection string.

```bash
# Terminal 1: the API on http://localhost:5000
cd backend
npm install
cp .env.example .env    # then fill in MONGO_URI and JWT_SECRET
npm run dev

# Terminal 2: the web app on http://localhost:5173
cd frontend
npm install
npm run dev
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

## Testing

There are 130 automated tests. None of them ever touches the real (Atlas) database.

| Layer | What it checks | Tests | Command |
|---|---|---|---|
| Backend unit | Rules, middleware, models and services in isolation (no database) | 54 | `cd backend; npm run test:unit` |
| Backend API | Real HTTP requests against the API and a throwaway MongoDB | 41 | `cd backend; npm run test:integration` |
| Frontend | Components and pages in a fake browser (jsdom), with the API mocked | 35 | `cd frontend; npm test` |

Line coverage is about 90% for the backend and 32% for the frontend. Run `npm run coverage` in either folder for a report.

The API tests start their own MongoDB with `mongodb-memory-server`. If your computer blocks that download,
run MongoDB in Docker and point the tests at it:

```powershell
docker run -d --name opsdesk-test-mongo -p 127.0.0.1:27018:27017 mongo:8
$env:TEST_MONGO_URI = 'mongodb://127.0.0.1:27018'
cd backend; npm test
```

## Possible Improvements
- HTTPS with a domain name, instead of a NodePort over HTTP
- Redis adapter for Socket.IO, so the backend can run more than one pod
- More frontend tests for the dashboard, services and users pages
