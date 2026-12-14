<template>
  <div class="splash">
    <!-- Animated Background -->
    <div class="background">
      <div class="circle circle1"></div>
      <div class="circle circle2"></div>
      <div class="circle circle3"></div>
    </div>
    <div class="content">
      <h1 class="title">TLK Beauty Store</h1>
      <div class="loader">
        <span></span>
        <span></span>
        <span></span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.splash {
  position: fixed;
  inset: 0;
  overflow: hidden;
  background: linear-gradient(135deg, #00B14F, #08C95D);
  display: flex;
  justify-content: center;
  align-items: center;
}

/* Background */

.background {
  position: absolute;
  inset: 0;
}

.circle {
  position: absolute;
  border-radius: 9999px;
  background: rgba(255, 255, 255, .08);
  animation: float 8s infinite ease-in-out;
}

.circle1 {
  width: 280px;
  height: 280px;
  top: -80px;
  left: -80px;
}

.circle2 {
  width: 180px;
  height: 180px;
  bottom: -50px;
  right: -40px;
  animation-delay: 2s;
}

.circle3 {
  width: 120px;
  height: 120px;
  top: 40%;
  right: 15%;
  animation-delay: 4s;
}

/* Content */

.content {
  position: relative;
  z-index: 2;
  text-align: center;
}

.title {
  margin-top: 24px;
  color: white;
  font-size: 30px;
  font-weight: 700;
  letter-spacing: .5px;
}

.subtitle {
  margin-top: 6px;
  color: rgba(255, 255, 255, .85);
  font-size: 15px;
}

/* Loader */

.loader {
  margin-top: 35px;
  display: flex;
  justify-content: center;
  gap: 8px;
}

.loader span {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  background: white;
  animation: bounce 1s infinite;
}

.loader span:nth-child(2) {
  animation-delay: .15s;
}

.loader span:nth-child(3) {
  animation-delay: .3s;
}

/* Animations */

@keyframes logoScale {
  from {
    opacity: 0;
    transform: scale(.75);
  }

  to {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes pulse {

  0%,
  100% {
    transform: scale(1);
  }

  50% {
    transform: scale(1.05);
  }
}

@keyframes bounce {

  0%,
  80%,
  100% {
    transform: translateY(0);
    opacity: .5;
  }

  40% {
    transform: translateY(-10px);
    opacity: 1;
  }
}

@keyframes float {

  0%,
  100% {
    transform: translateY(0) translateX(0);
  }

  50% {
    transform: translateY(-25px) translateX(15px);
  }
}
</style>