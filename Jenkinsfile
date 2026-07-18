pipeline {

    agent any

    stages {

        stage('Build Vue Docker') {
            steps {
                sh '''
                docker build \
                -t vue-frontend .
                '''
            }
        }


        stage('Run Container') {
            steps {
                sh '''
                docker stop vue-frontend || true
                docker rm vue-frontend || true

                docker run -d \
                --name vue-frontend \
                -p 80:80 \
                vue-frontend
                '''
            }
        }

    }
}