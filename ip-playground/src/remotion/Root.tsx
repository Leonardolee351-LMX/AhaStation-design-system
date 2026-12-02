import { Composition } from 'remotion'
import { MainAgentPreview } from './MainAgentPreview.tsx'

export const RemotionRoot = () => {
  return (
    <>
      <Composition
        id="MainAgent"
        component={MainAgentPreview}
        durationInFrames={90}
        fps={30}
        width={1080}
        height={1080}
      />
    </>
  )
}
