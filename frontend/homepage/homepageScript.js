
//offest for loading songs
let song_offset = 0;
let playlist_offset = 0;

const songArr = [];
let songIndex;
let currentUrlSongPlaying;
const audio = new Audio();
const songMap = new Map();


//time calcuation to seconds functions
function setTime(durration){
    let seconds;
    let minutes;

    seconds = Math.floor(durration % 60);
    minutes = Math.floor(durration / 60);
    return `${minutes}:${String(seconds).padStart(2,'0')}`
}

//fire load function when anchor is in view port
const song_library_anchor = document.getElementById('song-library-anchor');
let isloading = false;

const MissingContainer = document.getElementById('Missing-container');

const observer = new IntersectionObserver(async(entries) =>{
    if(entries[0].isIntersecting && !isloading){

        isloading = true;
        
        try{

            if(currentPage === 'song'){
                const response = await load_songs_to_library(song_offset);
                
                if(response.success){
                    response.songs.forEach(song=>{
                        songArr.push(song);
                        /*
                        songMap.set(song.songID,{   
                                songID : song.songID,
                                songName : song.songName,
                                artistName : song.artistName,
                                duration : song.duration,
                                imagePath : song.imagePath,
                                songPath : song.songPath
                            })
                        */
                        add_new_song_div(song);
                    })
                    
                    console.log(songArr);
                    //console.log(songMap);
                    song_offset += 100;
                }
                else if(response.status === 503){
                    document.body.style.overflow = 'hidden';
                    MissingContainer.classList.remove('hidden');
                    song_library_anchor.classList.add('hidden');
                    MissingImages(response);
                }
                else {
                    song_library_anchor.classList.add('hidden');
                }
            }
        }
        catch(error){
            console.log(error);
        }
        finally{
            isloading = false;
        }
        
    }
}, {rootMargin : '100px'})



//load song function
const songLib_body = document.getElementById('songLib-body');
async function load_songs_to_library (o){
    const url = `http://localhost:5000/song/loadSongs/${o}`;

    try{
        const response = await fetch(url,{
            method : 'GET',
            headers : {
                'Content-Type' : 'application/json'
            }
        })

        const data = await response.json();
        if(response.ok){
            return {success : true, songs: data.songs, message : data.message};
        }
        if(response.status === 503){
            return {
                success : false, message : data.message,
                status: response.status,
                MissingSongImage : data.songImageMissing,
                MissingPlaylistImage : data.playlistImageMissing}
        }
        else{
            return {success : false, message : data.message};
        }
    }
    catch(err){
        console.error(err);
        return {success : false, message : 'Error! server failed'};
    }

}



/* Missing import images function */
const missingSongImageDiv = document.getElementById('missing-songImage');
const missingPlaylistImageDiv = document.getElementById('missing-playlistImage');

function MissingImages(response){
    //fetches two booleans 
    const missingSongImage = response.MissingSongImage;
    const missingPlaylistImage = response.MissingPlaylistImage;

    if(missingPlaylistImage){
        missingPlaylistImageDiv.classList.remove('hidden');
    }
    if(missingSongImage){
        missingSongImageDiv.classList.remove('hidden');
    }
}


const MissingformDiv = document.getElementById('Missing-form');
const SongImagefile = document.getElementById('SongImagefile');
const PlaylistImagefile = document.getElementById('PlaylistImagefile');
MissingformDiv.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const formData = new FormData(MissingformDiv);

    const url = 'http://localhost:5000/restoreDefaultImgs'

    try{
        const response = await fetch(url,{
            method: 'POST',
            body: formData
        }) 

        const data = await response.json()
        if(response.ok){
            console.log(data.message);
            document.body.style.overflow = '';
            missingSongImageDiv.classList.add('hidden');
            missingPlaylistImageDiv.classList.add('hidden');
            MissingContainer.classList.add('hidden');
            song_library_anchor.classList.remove('hidden');
        }
    }
    catch(error){
        console.log(error);
    }
})




//create the new song elements to song body
function add_new_song_div(s){

    const fetchImage = `http://localhost:5000/${s.imagePath}`;

    const new_song_div = document.createElement('div');
    new_song_div.classList.add('song-div');
    new_song_div.dataset.songId = s.songID;
    new_song_div.innerHTML = `
            <div class="left">
                <div class="imgDiv">
                    <img src= "${fetchImage}" alt="song image">
                    <div class="playedSong"></div>
                </div>
                <div class="songInfo">
                    <p>${s.songName}</p>
                    <p>${s.artistName}</p>
                </div>
            </div>
            <div class="right">
                <button class="optionBTN">...</button>
                <p>${setTime(s.duration)}</p>
            </div>
    `;

    songLib_body.appendChild(new_song_div);
}


const songPageBTN = document.getElementById('songPageBTN');
const playlistPageBTN = document.getElementById('playlistPageBTN');
let currentPage = 'none';

if(songPageBTN.classList.contains('active')) {
    currentPage = 'song';
    observer.observe(song_library_anchor);

}
else{
    console.log('playlist page btn');
    currentPage = 'playlist'
}




const activationBTN = document.getElementById('activationBTN');
const add_song_container = document.getElementById('add-song-container');
const add_song_div = document.getElementById('add-song-div');
const close_song_container_btn = add_song_container.querySelector('.closeBTN');

/* action btn function*/
activationBTN.addEventListener('click', ()=>{
    switch(currentPage){
        case 'song':    
            
            add_song_container.classList.remove('hidden');
            document.body.style.overflow = 'hidden';
            break;
        default:
            console.log('error');
    }

})


/* close add-song-container */
const selected_file = document.getElementById('selected-file');
const song_name = document.getElementById('song-name');
const artist_name = document.getElementById('artist-name');
const song_added_status = document.getElementById('song-added-status');

close_song_container_btn.addEventListener('click', ()=>{
    add_song_container.classList.add('hidden');
    song_added_status.classList.add('hidden')
    document.body.style.overflow = '';
    selected_file.value = '';
    song_name.value = '';
    artist_name.value = '';
})


/* submit song to backend */
const submit_song_form = document.getElementById('song-form');
submit_song_form.addEventListener('submit', async(event)=>{

    //prevent refresh when submitting 
    event.preventDefault();

    try{
        
        //creates an object to store the data from the from
        const form_data = new FormData();

        //create an object to send to backend as it expects an object
        const songInfo = {
            songName: song_name.value,
            artistName: artist_name.value
        }

        //append data to formdata
        form_data.append('file', selected_file.files[0]);
        form_data.append('songInfo', JSON.stringify(songInfo));


        const response = await fetch('http://localhost:5000/song/UploadSong',{
            method: 'POST',
            body: form_data
        })

        const data = await response.json();
        if(response.ok){
            console.log('song has been added to library');
            selected_file.value = '';
            song_name.value = '';
            artist_name.value = '';
            
            songMap.set(response.newSong.songID, {
                    songID : response.newSong.songID,
                    songName : response.newSong.songName,
                    artistName : response.newSong.artistName,
                    duration : response.newSong.duration,
                    imagePath : response.newSong.imagePath,
                    songPath : response.newSong.songPath
            })

            load_songs_to_library(response.newSong);
        }
        else{
            console.log(data.message);
        }
        song_added_status.textContent = data.message;
    }
    catch(error){
        song_added_status.textContent = 'file is already stored or server error!';
        console.log(error);
    }
})


//play song
const audioDiv = document.getElementById('audioDiv');
const playingSongImage = document.getElementById('playingSongImage');
const audioBar = document.getElementById('audioBar');
const maxDurration = document.getElementById('maxDurration');
const currentDurration = document.getElementById('currentDurration');
const songtitle = document.getElementById('songtitle');
const songDiv = songLib_body.querySelectorAll('.song-div');

//pause btns
const pauseBTN = document.getElementById('pause');
const playBTN = document.getElementById('play');

songLib_body.addEventListener('click',async(event)=>{
    
    const songD = event.target.closest('.song-div');
    
    //if selected a song we must play it
    if(songD){

        const selectedSongID = Number(songD.dataset.songId);

        songIndex = songArr.findIndex(s => s.songID === selectedSongID);

        if(songIndex === -1){
            console.log("error");
            return;
        }

        await playSong(songIndex);
    }

})

//playsong func
async function playSong(songIndex){
    try{
        const url = `http://localhost:5000/song/playSong`;

         const response = await fetch(url,{
                method : 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({songPath : songArr[songIndex].songPath})
            })
            

            if(response.ok){
                const data = await response.blob();
                if(audioDiv.classList.contains('hidden')){
                    audioDiv.classList.remove('hidden');
                }

                //if trying to play another song and there is already one playing or loaded
                //remove it to load the next one
                if(currentUrlSongPlaying){
                   URL.revokeObjectURL(currentUrlSongPlaying);
                }

                currentUrlSongPlaying = URL.createObjectURL(data);

                const fetchImage = `http://localhost:5000/${songArr[songIndex].imagePath}`;
                //console.log(fetchImage);
                playingSongImage.src = fetchImage;

                songtitle.textContent = songArr[songIndex].songName;
                currentDurration.textContent = '0:00';
                //maxDurration.textContent = String (songArr[songIndex].duration);
                audio.src = currentUrlSongPlaying;

                await audio.play();

                playBTN.classList.add('hidden');
                pauseBTN.classList.remove('hidden');
            }
            else if(response.status === 404){
                //if we fail to play the song then something may be wrong with the song file
                await requestSongFileRepair(songIndex);
            }
    }   
    catch(e){
        console.error(e);
        return;
    }
}


async function requestSongFileRepair(songIndex){
    const missingSongFileContainer = document.getElementById('missingSongFileContainer');
    missingSongFileContainer.classList.remove('hidden');
    document.body.overflow = "hidden";

    const selectedSongID = songArr[songIndex].songID;

    const deleteBTN = document.getElementById('deleteMRCSong');
    deleteBTN.onclick = async()=>{
        //create this function to delete song
        const isOkay = await deleteSongFunc(selectedSongID);

        if(isOkay){
            const rowSong = songLib_body.querySelector(`.song-div[data-song-id="${selectedSongID}"]`);

            if(rowSong){
                rowSong.remove();
            }

            missingSongFileContainer.classList.add('hidden');
            document.body.overflow = '';
        }
    };

    const repairForm = document.getElementById('fixContainerForm');
    repairForm.onsubmit = async(e)=>{
        e.preventDefault();

        try{

            const nForm = new FormData(repairForm);

            //func to pass to back
            //create the fetch and catch api route 
            const isOkay = await repairSongFunc(nForm, selectedSongID);
            if(isOkay){
                missingSongFileContainer.classList.add('hidden');
                document.body.overflow = '';
                await playSong(songIndex);
            }

        }
        catch(error){
            console.log(error);
        }
    };
}

//delete song function
async function deleteSongFunc(selectedSongID){
    try{
        const url = 'http://localhost:5000/song/deleteSong';

        const response = await fetch(url,{
            method: 'DELETE',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({songIds : selectedSongID})
        });

        const data = await response.json();
        if(response.ok){
            console.log(data.message);
            return true;
        }

        console.error(data.message);
        return false; 
        
    }
    catch(e){
        console.error(e);
        return false; 
    }
}   

//repair song func
async function repairSongFunc(nForm, selectedSongID){
    try{
        const url = `http://localhost:5000/song/repairAudioFile/${selectedSongID}`;

        const response = await fetch(url,{
            method: 'PUT',
            body : nForm
        })

        const data = await response.json();
        if(response.ok){
            console.log(data.message);
            return true; 
        }

        console.log(data.message);
        return false; 
        
    }
    catch(e){
        console.error(e);
        return false;
    }
}

//pause song
const pauseplayDIV = document.getElementById('pauseplayDIV');
pauseplayDIV.addEventListener('click', async(e)=>{
    try{

        if(e.target.closest('#pause')){
            await audio.pause();
            pauseBTN.classList.add('hidden');
            playBTN.classList.remove('hidden');
        }
        else if(e.target.closest('#play')){
            await audio.play();
            playBTN.classList.add('hidden');
            pauseBTN.classList.remove('hidden');
        }

    }
    catch(e){
        console.log(e);
    }
})

//audio bar function


audio.addEventListener('timeupdate', ()=>{
    audioBar.value = audio.currentTime;
    currentDurration.textContent = setTime(audio.currentTime);
})

audio.addEventListener('loadedmetadata', ()=>{
    audioBar.max = audio.duration;
    maxDurration.textContent = setTime(audio.duration);
})

audioBar.addEventListener('input', ()=>{
    audio.currentTime = audioBar.value;
})

audio.addEventListener('ended', async()=>{
    console.log('songFinished');

    songIndex = (songIndex + 1) %  songArr.length;

    const url = `http://localhost:5000/song/playSong`;

        try{
            const response = await fetch(url,{
                method : 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({songPath : songArr[songIndex].songPath})
            })
            
            const data = await response.blob();

            if(response.ok){
                if(audioDiv.classList.contains('hidden')){
                    audioDiv.classList.remove('hidden');
                }

                //if trying to play another song and there is already one playing or loaded
                //remove it to load the next one
                if(currentUrlSongPlaying){
                   URL.revokeObjectURL(currentUrlSongPlaying);
                }

                currentUrlSongPlaying = URL.createObjectURL(data);

                const fetchImage = `http://localhost:5000/${songArr[songIndex].imagePath}`;
                //console.log(fetchImage);
                playingSongImage.src = fetchImage;

                songtitle.textContent = songArr[songIndex].songName;
                currentDurration.textContent = '0:00';
                //maxDurration.textContent = String (songArr[songIndex].duration);
                audio.src = currentUrlSongPlaying;
                await audio.play();
                playBTN.classList.add('hidden');
                pauseBTN.classList.remove('hidden');
            }
        }
        catch(err){
            console.log(err);
        }

})