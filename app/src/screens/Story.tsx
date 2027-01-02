import { useEffect, useRef, useState } from 'react'
import { phoneIsQuiet } from '../lib/native'
import { sheetOpen } from '../lib/sheet'
import { getState, reachStory, setSettings } from '../lib/store'
import { STORIES, storyUrl } from '../lib/stories'

type Word = { cc: 'at'; at: number; of: number } | { cc: 'exit' | 'keep' } | { cc: 'sound'; on: boolean }

/** How much room the clock and the gesture bar take, in px. A page inside a frame can't see that for itself. */
function edges() {
  const probe = document.createElement('div')
  probe.style.cssText = 'position:fixed;visibility:hidden;padding-top:var(--safe-area-inset-top,env(safe-area-inset-top,0px));padding-bottom:var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px))'
  document.body.append(probe)
  const { paddingTop, paddingBottom } = getComputedStyle(probe)
  probe.remove()
  return { top: parseInt(paddingTop) || 0, bottom: parseInt(paddingBottom) || 0 }
}

/** Plays a story page. See public/j/journey.js for what the two say to each other. */
export function StoryPlayer({ n, onExit, onEnd }: { n: number; onExit: () => void; onEnd: () => void }) {
  const story = STORIES.get(n)!
  const frame = useRef<HTMLIFrameElement>(null)
  const [src, setSrc] = useState('')
  const way = useRef({ onExit, onEnd })
  way.current = { onExit, onEnd }

  useEffect(() => {
    let here = true
    void phoneIsQuiet()
      .catch(() => false)
      .then((quiet) => {
        if (!here) return
        const { half, settings } = getState()
        const { top, bottom } = edges()
        const ask = new URLSearchParams({ at: String(half?.n === n ? half.at : 0), sound: settings.sounds && !quiet ? '1' : '0', touch: settings.touch ? '1' : '0', top: String(top), bottom: String(bottom) })
        setSrc(`${storyUrl(story)}#${ask}`)
      })
    const hear = ({ source, data }: MessageEvent<Word>) => {
      if (source !== frame.current?.contentWindow) return
      if (data.cc === 'at') reachStory(n, data.at, data.of)
      else if (data.cc === 'exit') way.current.onExit()
      else if (data.cc === 'keep') way.current.onEnd()
      else if (data.cc === 'sound') setSettings({ sounds: data.on })
    }
    window.addEventListener('message', hear)
    // The phone's back button first closes what the story has open.
    const letGo = sheetOpen(() => {
      if (frame.current?.contentWindow) frame.current.contentWindow.postMessage({ cc: 'back' }, location.origin)
      else way.current.onExit()
    })
    return () => {
      here = false
      window.removeEventListener('message', hear)
      letGo()
    }
  }, [n, story])

  return <div className="over story">{src && <iframe ref={frame} title={story.hook} src={src} onLoad={() => frame.current?.contentWindow?.focus()} />}</div>
}
