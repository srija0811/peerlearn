# PeerLearn – Student Skill Exchange Platform

<p align="center">
  <strong>A Student-to-Student Skill Exchange and Learning Platform</strong>
</p>

## 1. Project Overview

PeerLearn is a web-based Student Skill Exchange Platform that helps students share their knowledge, teach skills to other students, and learn new skills from their peers.

Students can create profiles, list the skills they can teach, select the skills they want to learn, discover other students with matching interests, and send skill exchange requests.

The project also includes a dashboard, learning sessions, a leaderboard, an admin dashboard, and basic coding quizzes.

PeerLearn is developed using React, Java, Spring Boot, and MySQL. DevOps tools such as Git, GitHub, Maven, Jenkins, Docker, and Kubernetes are used for version control, build automation, containerization, and deployment.

## 2. Problem Statement

Many students have different technical and non-technical skills, but they do not always have an easy way to share their knowledge with other students.

Traditional learning platforms mainly focus on instructor-to-student learning.

PeerLearn provides a student-to-student learning environment where students can teach the skills they know and learn the skills they need.

## 3. Objectives

- To provide a platform for students to exchange skills.
- To encourage peer-to-peer learning.
- To help students discover learning partners.
- To provide skill matching based on student interests.
- To manage skill exchange requests.
- To organize learning sessions.
- To provide basic coding practice through quizzes.
- To encourage collaboration and knowledge sharing.

## 4. Main Features

### Student Features

- Student registration and login.
- Student profile management.
- Add skills that they can teach.
- Add skills that they want to learn.
- Browse other student profiles.
- Find students based on matching skills.
- View skill match percentages.
- Send skill exchange requests.
- Accept or reject exchange requests.
- Manage learning sessions.
- View recent activity.
- Participate in the leaderboard.
- Practice basic coding quizzes.

### Admin Features

- Admin login.
- Admin dashboard.
- View and manage student-related information.
- Monitor platform activity.

### Skill Categories

- Programming
- Aptitude
- Communication
- Design

## 5. Technology Stack

### Frontend Technologies

| Technology | Purpose |
|---|---|
| HTML / JSX | Webpage structure and React component markup |
| React.js | Building user interfaces |
| JavaScript | Application functionality |
| CSS | Styling |
| Tailwind CSS | Utility-based styling and responsive design |
| Vite | Frontend development server and build tool |

### Backend Technologies

| Technology | Purpose |
|---|---|
| Java | Backend programming language |
| Spring Boot | Backend application development |
| REST APIs | Communication between frontend and backend |
| MySQL | Database management |
| Maven | Dependency management and application build |

### DevOps Tools

| Tool | Purpose |
|---|---|
| Git | Version control |
| GitHub | Source code repository |
| Jenkins | CI/CD automation |
| Docker | Application containerization |
| Docker Compose | Managing multiple containers |
| Kubernetes | Container orchestration and deployment |
| VS Code | Code development and editing |

## 6. System Architecture

PeerLearn follows a frontend-backend-database architecture with a DevOps workflow.

```text
                  STUDENT / ADMIN
                         |
                         v
                REACT FRONTEND
              HTML / JSX / CSS
              JavaScript / Tailwind
                         |
                         v
                    REST APIs
                         |
                         v
              JAVA SPRING BOOT
                   BACKEND
                         |
                         v
                  MYSQL DATABASE
                         |
                         v
                  DATA RESPONSE
                         |
                         v
                 REACT FRONTEND
```

### DevOps Architecture

```text
              DEVELOPER
                  |
                  v
              GIT / GITHUB
                  |
                  v
                JENKINS
                  |
                  v
             MAVEN BUILD
                  |
                  v
             TESTING
                  |
                  v
              PACKAGING
                  |
                  v
                DOCKER
                  |
                  v
             DOCKER IMAGE
                  |
                  v
             KUBERNETES
                  |
                  v
           PEERLEARN APPLICATION
```

**Note:** The Jenkins pipeline automates checkout, build, testing, packaging, Docker connection testing, Docker image creation, and image verification. Kubernetes deployment is configured separately using YAML files.

## 7. Project Architecture Explanation

### Frontend

The frontend is developed using React, JavaScript, and Tailwind CSS.

It provides the user interface for registration, login, dashboard, student profiles, skill exchange requests, sessions, and quizzes.

### Backend

The backend is developed using Java and Spring Boot.

It handles application logic, user authentication, skill matching, exchange requests, session management, and communication with the database through REST APIs.

### Database

MySQL is used to store application information such as student details, skills, exchange requests, and session-related data.

### Frontend and Backend Integration

The React frontend communicates with the Spring Boot backend through REST APIs.

The backend processes requests and interacts with MySQL to store or retrieve information.

### DevOps

Git and GitHub manage source code. Jenkins automates the CI/CD pipeline. Docker packages the application into containers. Kubernetes manages the deployment and related resources.

## 8. Project File Structure

```text
PeerLearn/
│
├── src/
│   ├── components/
│   ├── pages/
│   └── ...
│
├── public/
│
├── spring-boot-backend/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/
│   │   │   └── resources/
│   │   │
│   │   └── test/
│   │
│   └── pom.xml
│
├── k8s/
│   ├── 00-namespace.yaml
│   ├── 01-mysql-secret.yaml
│   ├── 02-mysql-pvc.yaml
│   ├── 03-mysql-deployment.yaml
│   ├── 04-mysql-service.yaml
│   ├── 05-app-deployment.yaml
│   └── 06-app-service.yaml
│
├── Dockerfile
├── docker-compose.yml
├── Jenkinsfile
├── package.json
├── vite.config.ts
├── server.ts
└── .gitignore
```

### Important Files and Folders

| File / Folder | Description |
|---|---|
| `src/` | Frontend source code |
| `public/` | Static assets |
| `spring-boot-backend/` | Java Spring Boot backend |
| `pom.xml` | Maven dependencies and build configuration |
| `Dockerfile` | Instructions to build Docker image |
| `docker-compose.yml` | Configuration for multiple containers |
| `Jenkinsfile` | Jenkins pipeline definition |
| `k8s/` | Kubernetes YAML configuration files |
| `package.json` | Frontend dependencies and scripts |
| `vite.config.ts` | Vite configuration |
| `server.ts` | Frontend server and API proxy configuration |
| `.gitignore` | Files excluded from Git tracking |

*The displayed folder tree is a guide; retain the actual folder and file names present in your project.*

## 9. Step-by-Step Development Procedure

### Step 1: Project Planning

First, the project idea and requirements were identified.

The main goal was to develop a platform where students can teach their skills and learn from other students.

### Step 2: Frontend Development

The user interface was developed using React, JavaScript, HTML/JSX, and Tailwind CSS.

The frontend includes:

- Login and registration pages.
- Student dashboard.
- Student profiles.
- Skill selection.
- Skill matching.
- Exchange requests.
- Learning sessions.
- Coding quizzes.

### Step 3: Backend Development

The backend was developed using Java and Spring Boot.

REST APIs were created to handle frontend requests and application functionality.

### Step 4: Database Integration

MySQL was configured as the database.

The Spring Boot backend communicates with MySQL to store and retrieve application data.

### Step 5: Frontend and Backend Integration

The frontend and backend were connected through REST APIs.

When a student performs an action on the frontend, the request is sent to the backend. The backend processes it and communicates with MySQL when required.

### Step 6: Build and Testing

Maven was used to manage backend dependencies, build the application, run tests, and package the application.

Command:

```bash
mvn clean package
```

### Step 7: Version Control

Git was used to track source code changes.

GitHub was used to host and manage the project repository.

### Step 8: Jenkins CI/CD Pipeline

A Jenkins pipeline was configured using a Jenkinsfile.

The pipeline automates the following stages:

1. Checkout
2. Maven Build
3. Test
4. Package
5. Docker Connection Test
6. Docker Build
7. Docker Image Verification

### Step 9: Docker Containerization

Docker was used to package the application into a Docker image.

Docker Compose was configured to manage the PeerLearn application and MySQL containers together.

### Step 10: Kubernetes Deployment

Kubernetes was used to deploy and manage the application resources.

YAML configuration files were created for:

- Namespace
- MySQL Secret
- Persistent Volume Claim
- MySQL Deployment
- MySQL Service
- Application Deployment
- Application Service

## 10. Jenkins CI/CD Pipeline

Jenkins is an open-source automation server used to automate build, testing, and deployment-related tasks.

PeerLearn uses a Declarative Jenkins Pipeline.

### Pipeline Stages

| Stage | Description |
|---|---|
| Checkout | Fetches source code from GitHub |
| Maven Build | Builds the Java application |
| Test | Executes automated test cases |
| Package | Packages the application into a JAR file |
| Docker Connection Test | Checks Docker connectivity |
| Docker Build | Builds the Docker image |
| Docker Image Verification | Verifies successful image creation |

### Jenkins Pipeline Syntax

```groovy
pipeline {
    agent any

    stages {
        stage('Checkout') {
            steps {
                // Checkout source code
            }
        }

        stage('Maven Build') {
            steps {
                // Build application
            }
        }

        stage('Test') {
            steps {
                // Execute tests
            }
        }

        stage('Package') {
            steps {
                // Package application
            }
        }

        stage('Docker Connection Test') {
            steps {
                // Verify Docker connection
            }
        }

        stage('Docker Build') {
            steps {
                // Build Docker image
            }
        }

        stage('Docker Image Verification') {
            steps {
                // Verify Docker image
            }
        }
    }
}
```

The above is a simplified illustration of the pipeline structure. The actual Jenkinsfile contains the executable commands and configuration.

## 11. Docker Implementation

Docker is used for containerization.

### Important Docker Components

| Component | Description |
|---|---|
| Dockerfile | Contains image build instructions |
| Docker Image | Template used to create containers |
| Docker Container | Running instance of an image |
| Docker Engine | Builds and runs containers |
| Docker Compose | Manages multiple containers |
| Docker Volume | Provides persistent storage |
| Docker Network | Enables container communication |

### PeerLearn Docker Containers

- `peerlearn-app` – Application container.
- `peerlearn-mysql` – MySQL database container.

### Important Docker Commands

Check Docker version:

```bash
docker --version
```

List Docker images:

```bash
docker images
```

List running containers:

```bash
docker ps
```

List all containers:

```bash
docker ps -a
```

Build Docker image:

```bash
docker build -t peerlearn-app:1.1 .
```

Start a stopped container:

```bash
docker start peerlearn-app
```

Stop a container:

```bash
docker stop peerlearn-app
```

View container logs:

```bash
docker logs peerlearn-app
```

Start services using Docker Compose:

```bash
docker compose up -d
```

Stop Compose services:

```bash
docker compose down
```

## 12. Kubernetes Implementation

Kubernetes is an open-source container orchestration platform.

It is used to deploy, manage, and scale containerized applications.

### Important Kubernetes Terms

| Term | Description |
|---|---|
| Cluster | Group of Kubernetes nodes |
| Node | Machine in a Kubernetes cluster |
| Pod | Smallest deployable unit |
| Deployment | Manages Pods and replicas |
| Service | Provides network access to Pods |
| Namespace | Organizes Kubernetes resources |
| Secret | Stores sensitive information |
| ConfigMap | Stores non-sensitive configuration |
| PVC | Requests persistent storage |
| NodePort | Exposes a service through a node port |

### PeerLearn Kubernetes Files

| File | Purpose |
|---|---|
| `00-namespace.yaml` | Creates PeerLearn namespace |
| `01-mysql-secret.yaml` | Stores database credentials |
| `02-mysql-pvc.yaml` | Requests persistent storage |
| `03-mysql-deployment.yaml` | Configures MySQL Pods |
| `04-mysql-service.yaml` | Provides MySQL network access |
| `05-app-deployment.yaml` | Configures application Pods |
| `06-app-service.yaml` | Exposes the application |

### Important Kubernetes Commands

Check cluster nodes:

```bash
kubectl get nodes
```

Check Pods:

```bash
kubectl get pods -n peerlearn
```

Check Deployments:

```bash
kubectl get deployments -n peerlearn
```

Check Services:

```bash
kubectl get services -n peerlearn
```

Check Namespaces:

```bash
kubectl get namespaces
```

Apply a YAML file:

```bash
kubectl apply -f filename.yaml
```

Apply all YAML files in the Kubernetes folder:

```bash
kubectl apply -f k8s/
```

View Pod details:

```bash
kubectl describe pod POD_NAME -n peerlearn
```

View Pod logs:

```bash
kubectl logs POD_NAME -n peerlearn
```

## 13. Database Configuration

PeerLearn uses MySQL as its relational database.

The database connection is configured in the Spring Boot backend.

Database configuration is managed through application properties and environment variables.

Example configuration:

```properties
spring.datasource.url=${DB_URL}
spring.datasource.username=${DB_USERNAME}
spring.datasource.password=${DB_PASSWORD}

spring.jpa.hibernate.ddl-auto=update
```

The actual environment variable names and configuration should match the backend configuration used in the project.

**Security:** Do not commit real database passwords, API keys, or other secrets to GitHub. Use environment variables or Kubernetes Secrets.

## 14. Testing

The backend application uses automated tests to verify application functionality.

The project includes tests for:

- Admin and dashboard functionality.
- Exchange requests and learning sessions.
- Skill matching.
- Spring Boot application context.

The tests help identify errors and verify that important application features work as expected.

## 15. Installation and Execution

### Prerequisites

Install the following software:

- Java JDK 21
- Maven
- Node.js and npm
- MySQL
- Git
- Docker Desktop
- Kubernetes-enabled Docker Desktop (for local Kubernetes deployment)
- Jenkins (for CI/CD)

### Step 1: Clone the Repository

```bash
git clone https://github.com/srija0811/peerlearn.git
```

### Step 2: Open the Project

```bash
cd PeerLearn
```

### Step 3: Install Frontend Dependencies

```bash
npm install
```

### Step 4: Start the Frontend

```bash
npm run dev
```

### Step 5: Build the Backend

Open the backend folder:

```bash
cd spring-boot-backend
```

Build the backend:

```bash
mvn clean package
```

### Step 6: Run the Backend

Configure the required database connection settings and run the generated JAR file.

Example:

```bash
java -jar target/*.jar
```

### Step 7: Run Using Docker Compose

From the project root directory:

```bash
docker compose up -d --build
```

Check containers:

```bash
docker ps
```

### Step 8: Deploy Using Kubernetes

Make sure the Docker image is available to the Kubernetes cluster and the required configuration and secrets are set.

Apply Kubernetes manifests:

```bash
kubectl apply -f k8s/
```

Check the deployment:

```bash
kubectl get pods -n peerlearn
```

Check services:

```bash
kubectl get services -n peerlearn
```

**Note:** Configure the database environment variables, image name, ports, and frontend/backend connection settings according to the actual project files before running these commands.

## 16. Git and GitHub Commands

Initialize Git:

```bash
git init
```

Add files:

```bash
git add .
```

Commit changes:

```bash
git commit -m "Initial PeerLearn project"
```

Connect GitHub repository:

```bash
git remote add origin https://github.com/srija0811/peerlearn.git
```

Set main branch:

```bash
git branch -M main
```

Push code:

```bash
git push -u origin main
```

For future updates:

```bash
git add .
git commit -m "Updated PeerLearn project"
git push origin main
```

## 17. Advantages of PeerLearn

- Encourages collaborative learning.
- Helps students share knowledge.
- Makes skill discovery easier.
- Supports peer-to-peer interaction.
- Provides an organized skill exchange process.
- Uses a modern full-stack architecture.
- Demonstrates practical DevOps implementation.

## 18. Future Enhancements

- Real-time chat between students.
- Video-based learning sessions.
- Improved skill recommendation system.
- Advanced coding challenges.
- More detailed analytics.
- Improved mobile responsiveness.

## 19. Conclusion

PeerLearn is a Student Skill Exchange Platform designed to encourage students to teach, learn, and share knowledge with each other.

The project combines frontend development, backend development, database integration, and DevOps practices.

React and Tailwind CSS are used for the frontend, Java and Spring Boot for the backend, and MySQL for database management.

Git and GitHub are used for version control, Maven for building and testing, Jenkins for CI/CD automation, Docker for containerization, and Kubernetes for container orchestration and deployment.

This project provides practical experience in full-stack application development and DevOps tools.

## 20. Author

**Developed by:** Srija

**Project Name:** PeerLearn – Student Skill Exchange Platform

**Domain:** Full Stack Development and DevOps

**GitHub:** https://github.com/srija0811

---

**PeerLearn – Learn Together, Grow Together!**
