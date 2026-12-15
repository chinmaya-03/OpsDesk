@Library('Shared') _

pipeline {
  agent any

  options {
    // Both builds would need the same MongoDB port, so run one at a time.
    disableConcurrentBuilds()
    // Stop a stuck build instead of letting it run forever.
    timeout(time: 20, unit: 'MINUTES')
    // Keep only the last 10 builds, to save disk space.
    buildDiscarder(logRotator(numToKeepStr: '10'))
  }

  triggers {
    // Look for new commits about every 5 minutes.
    pollSCM('H/5 * * * *')
  }

  environment {
    // A temporary database for the API tests. Never the real Atlas one.
    TEST_MONGO_URI = 'mongodb://127.0.0.1:27018'
    // Where Jenkins installed the SonarQube scanner.
    SONAR_HOME = tool 'Sonar'
  }

  stages {
    stage('Backend: install') {
      steps {
        dir('backend') {
          sh 'npm ci'
        }
      }
    }

    stage('Backend: test') {
      steps {
        // Remove a leftover container from an aborted build, then start a fresh one.
        sh 'docker rm -f opsdesk-ci-mongo || true'
        sh 'docker run -d --name opsdesk-ci-mongo -p 127.0.0.1:27018:27017 mongo:8'
        dir('backend') {
          // Runs all tests and creates the coverage report for SonarQube.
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
    // Runs whether the build passed or failed.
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