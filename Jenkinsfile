// Noirscope website: builds and checks each change on main. It goes live only when a person starts it and chooses that.
// Runs on a Mac with Node. The steps are in tools/site.sh. The server is the name "spendra-vm" in ~/.ssh/config of that Mac.
pipeline {
  agent any
  parameters {
    choice(name: 'DO', choices: ['Only check', 'Put it live', 'Go back to the version before'], description: 'Only check changes nothing. Put it live replaces the website and keeps the version before, so that you can go back one time.')
  }
  triggers { pollSCM('H/5 * * * *') } // a laptop cannot be called by GitHub
  options {
    disableConcurrentBuilds()
    timestamps()
    timeout(time: 10, unit: 'MINUTES')
    buildDiscarder(logRotator(numToKeepStr: '20'))
  }
  environment {
    PATH = "/opt/homebrew/bin:/usr/local/bin:${env.PATH}"
    SITE_SERVER = 'spendra-vm'
    SITE_URL = 'https://noirscope.spendra.in'
  }
  stages {
    stage('Build and check') {
      when { expression { params.DO != 'Go back to the version before' } }
      steps { sh 'tools/site.sh check' }
    }
    stage('Put it live') {
      when { expression { params.DO == 'Put it live' } }
      steps { sh 'tools/site.sh deploy' }
    }
    stage('Go back') {
      when { expression { params.DO == 'Go back to the version before' } }
      steps { sh 'tools/site.sh back' }
    }
  }
}
