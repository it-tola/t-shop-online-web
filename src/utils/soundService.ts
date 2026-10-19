/**
 * Sound notification helper for Chat
 * Plays notification sound from /sounds/notification.wav located in public folder
 */
class SoundService {
  private audio: HTMLAudioElement | null = null

  private initAudio() {
    if (typeof window === 'undefined') return null
    if (!this.audio) {
      this.audio = new Audio('/sounds/notification.wav')
      this.audio.preload = 'auto'
    }
    return this.audio
  }

  private lastPlayedTime = 0

  public playNotification() {
    try {
      const now = Date.now()
      if (now - this.lastPlayedTime < 400) {
        return // Ignore rapid successive triggers within 400ms
      }
      this.lastPlayedTime = now

      const audio = this.initAudio()
      if (audio) {
        audio.currentTime = 0
        const promise = audio.play()
        if (promise !== undefined) {
          promise.catch((err) => {
            // Handle browser autoplay policy restrictions silently
            console.debug('Autoplay audio blocked or error:', err)
          })
        }
      }
    } catch (e) {
      console.debug('Unable to play sound:', e)
    }
  }
}

export const soundService = new SoundService()

