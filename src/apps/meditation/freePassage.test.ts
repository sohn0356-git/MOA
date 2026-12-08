import {afterEach,expect,it,vi} from 'vitest'
import {parsePassage,validPassage,loadFreePassage,scriptureCatalog} from './freePassage'
afterEach(()=>vi.unstubAllGlobals())
it('parses whole chapters and exact verse ranges with canonical bounds',()=>{
 expect(parsePassage('시편 23편')).toEqual({book:'시편',chapter:23,start:1,end:6})
 expect(parsePassage('요한복음 3:16–21')).toEqual({book:'요한복음',chapter:3,start:16,end:21})
 for(const query of ['요한복음 99:1','요한복음 3:0','시편 23:6-2','시편 23:7','없는책 1:1'])expect(parsePassage(query)).toBeNull()
 expect(scriptureCatalog).toHaveLength(66);expect(validPassage({book:'시편',chapter:1.5,start:1,end:2})).toBe(false)
})
it('loads only requested book and exact verses, rejects missing text and retries failures',async()=>{
 const fetcher=vi.fn().mockResolvedValueOnce({ok:false}).mockResolvedValue({ok:true,json:async()=>({translation:'WEB',chapters:{'3':{'16':'For God so loved','17':'For God did not send'}}})})
 vi.stubGlobal('fetch',fetcher)
 const passage={book:'요한복음',chapter:3,start:16,end:17}
 await expect(loadFreePassage('en',passage)).rejects.toThrow()
 expect((await loadFreePassage('en',passage)).verses.map(v=>v.number)).toEqual([16,17])
 expect(fetcher.mock.calls[0][0]).toContain('scripture/library/en/john.json')
 await expect(loadFreePassage('en',{...passage,end:18})).rejects.toThrow('일부 구절')
})
