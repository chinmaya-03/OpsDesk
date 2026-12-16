@Library('Shared') _

pipeline {
  agent any

  options {
    disableConcurrentBuilds()
    timeout(time: 20, unit: 'MINUTES')
    buildDiscarder(logRotator(numToKeepStr: '10'))
  }

  triggers {
    pollSCM('H/5 * * * *')
  }

  environment {
    TEST_MONGO_URI = 'mongodb://127.0.0.1:27018'
    SONAR_HOME = tool 'Sonar'
    IMAGE_TAG = sh(script: 'git log -1 --format=%h -- backend frontend', returnStdout: true).trim()
  }

  stages {
    stage('Trivy: File System Scan') {
      steps {
        trivy_scan()
      }
    }

    stage('Backend: install') {
      steps {
        dir('backend') {
          sh 'npm ci'
        }
      }
    }

    stage('Backend: test') {
      steps {
        sh 'docker rm -f opsdesk-ci-mongo || true'
        sh 'docker run -d --name opsdesk-ci-mongo -p 127.0.0.1:27018:27017 mongo:8'
        dir('backend') {
          sh 'npm run coverage'
        }
      }
    }

    stage('Frontend: install') {
      steps {
        dir('frontend') {
          sh 'npm ci'
        }
      }
    }

    stage('Frontend: lint and test') {
      steps {
        dir('frontend') {
          sh 'npm run lint'
          sh 'npm run coverage'
        }
      }
    }

    stage('SonarQube: Code Analysis') {
      steps {
        sonarqube_analysis('Sonar', 'opsdesk', 'opsdesk')
      }
    }

    stage('SonarQube: Quality Gate') {
      steps {
        sonarqube_code_quality()
      }
    }

    stage('Docker: Build Images') {
      steps {
        dir('backend') {
          docker_build('opsdesk-backend', env.IMAGE_TAG)
        }
        dir('frontend') {
          docker_build('opsdesk-frontend', env.IMAGE_TAG)
        }
      }
    }

    stage('Docker: Push to Docker Hub') {
      steps {
        docker_push('dockerHub', 'opsdesk-backend', env.IMAGE_TAG)
        docker_push('dockerHub', 'opsdesk-frontend', env.IMAGE_TAG)
      }
    }

    stage('Helm: Update Image Tag') {
      steps {
        withCredentials([gitUsernamePassword(credentialsId: 'Github-cred')]) {
          sh '''
            sed -i "s/^imageTag:.*/imageTag: '$IMAGE_TAG'/" helm/opsdesk/values.yaml

            if git diff --quiet helm; then
              echo "Image tag is already up to date"
            else
              git config user.name "jenkins"
              git config user.email "jenkins@opsdesk.local"
              git commit -m "ci: deploy image $IMAGE_TAG" helm
              git push origin HEAD:feature/devops
            fi
          '''
        }
      }
    }
  }

  post {
    always {
      sh 'docker rm -f opsdesk-ci-mongo || true'
    }
    success {
      send_email('SUCCESS')
    }
    failure {
      send_email('FAILED')
    }
  }
}
