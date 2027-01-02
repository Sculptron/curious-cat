import { useState } from 'react'
import { sharePicture } from '../lib/native'
import { storyPicture } from '../lib/storyPicture'
import { STORIES, cab, shelf, thing } from '../lib/stories'
import { Go, Pose, Soft } from './Bits'

/** The cat holds up what the story was about. */
export function FoundScreen({ n, first, onPut }: { n: number; first: boolean; onPut: () => void }) {
  return (
    <div className="over found" style={{ '--c': shelf(n).colour } as React.CSSProperties}>
      <small>{first ? 'You found your first one' : 'You found one'}</small>
      <div className="held">
        <Pose name="present" className="holder" />
        <img className="big" src={cab(`big-${n}`)} alt="" />
      </div>
      <div>
        <h1>{thing(n).name}</h1>
        <p>{STORIES.get(n)!.now}</p>
      </div>
      <Go onClick={onPut}>Put it in your cabinet</Go>
    </div>
  )
}

/** The picture for a friend, with the words beside it for copying. */
export function SendPicture({ n, onClose }: { n: number; onClose: () => void }) {
  const { tell } = STORIES.get(n)!
  const [said, setSaid] = useState('')
  const [busy, setBusy] = useState(false)
  const share = async () => {
    if (busy) return
    setBusy(true)
    setSaid('')
    try {
      setSaid(await sharePicture(await storyPicture(n, tell), thing(n).name, tell))
    } catch {
      setSaid('That didn’t work. Try once more.')
    } finally {
      setBusy(false)
    }
  }
  const copy = () =>
    navigator.clipboard.writeText(tell).then(
      () => setSaid('Copied'),
      () => setSaid('This phone doesn’t allow copying here.'),
    )
  return (
    <div className="over send" role="dialog" aria-modal="true" aria-label="Send this picture">
      <h2>Send this picture</h2>
      <figure style={{ '--c': shelf(n).colour } as React.CSSProperties}>
        <img src={cab(`big-${n}`)} alt="" />
        <b>{tell}</b>
        <span>
          <Pose name="idle" />
          Found on Curious Cat
        </span>
      </figure>
      <div>
        <p role="status">{said}</p>
        <Go onClick={() => void share()}>Share</Go>
        <Soft onClick={() => void copy()}>Copy the words</Soft>
        <Soft onClick={onClose}>Close</Soft>
      </div>
    </div>
  )
}
