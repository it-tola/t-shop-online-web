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

  public playNotification() {
    try {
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

