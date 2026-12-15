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
  }

  post {
    always {
      sh 'docker rm -f opsdesk-ci-mongo || true'
    }
    success {
      echo 'All tests and quality checks passed.'
    }
    failure {
      echo 'Build failed. Open the red stage to see why.'
    }
  }
}