import db from '../database/db.js';
import {parseFile} from 'music-metadata';
import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const UploadSong = async(req,res)=>{
   try{
       const file = req.file;
       const default_IMG_path = path.join('SongImage', `song-place-holder.webp`);
       //checks if are file
       if(!file){
            return res.status(400).json({message: 'Error! there are no files inputted'})
       }
       
       //gets extra info from frontend
       //you cant send json so backend because of middleware 
       //it expects audio files with fieldname: file
       //so send json as a string and its parse here. 
       const songInfo = JSON.parse(req.body.songInfo);

            //store info to database
            const metadata = await parseFile(file.path);

            // debug console.log({songname : si.songName, artistName : si.artistName, duration : metadata.format.duration, path : match.path, image: default_IMG_path})

          db.prepare(
               `INSERT INTO songLib
                (songName, artistName, duration, songPath, imagePath)
                VALUES(?,?,?,?,?)`
          ).run(
               songInfo.songName,
               songInfo.artistName,
               metadata.format.duration,
               file.path,
               default_IMG_path
          );

          const newSong = {
               songName : songInfo.songName,
               artistName : songInfo.artistName,
               duration : metadata.format.duration,
               songPath : file.path,
               imagePath : default_IMG_path
          }

          console.log('song has been inserted to db \n');


       return res.status(200).json({message: "Success", newSong : newSong})
   }
   catch(error){
     console.log(error);
     return res.status(500).json({message: "internal server error"});
   }
   
}

export const deleteSong = async(req,res)=>{
     try{
          
          //gets list of chosen song id 
          const songIds = req.body.songIds;

          //iterates through them
          for(const id of songIds){

               //searches for them in the db
               const row =  db.prepare('select songPath from songLib where songID = ?').get(id);

               //if nun found continue
               if(!row){
                    continue;
               }

               //gets song path
               const songPath = row.songPath;

               //waits for deletion of the directory 
               await fsp.unlink(songPath);
               
               //deletes from the db
               db.prepare(
                    `DELETE from songLib
                    where songID = ?`
               ).run(id);
               
          }

          //return message
          return res.status(200).json({message: 'song library has been updated!'});
     }
     catch(error){
          console.log(error.message);
          return res.status(500).json({message: "internal server error!"});
     }
}

export const editSong = (req,res)=>{
     try{
          const songId = req.params.id;
          const {newSongName, newArtistName} = JSON.parse(req.body.newSongInfo);


          if(!newSongName?.trim() && !newArtistName?.trim() && !req.file){
               return res.status(400).json({message: 'no change was sent'});
          }

          const checkValid = db.prepare(`select * from songLib where songID = ?`).get(songId);
          if(!checkValid){
               return res.status(400).json({message: 'song does not exist'});
          }

          const SongName = newSongName?.trim() ? newSongName.trim() : checkValid.songName;
          const ArtistName = newArtistName?.trim() ? newArtistName.trim() : checkValid.artistName;
          let imagePath = checkValid.imagePath;

          //if there is a image file sent check if its new or pre-existing
          if(req.file){
               const existingPath = path.join('SongImage', req.file.filename);
               const tempPath = req.file.path;
               if(fs.existsSync(existingPath)){
                    console.log(`file already exist`)
                    fs.unlinkSync(tempPath);
               }
               else{
                    console.log('file is new')
                    fs.renameSync(tempPath, existingPath);
               }

               imagePath = existingPath;
          }

          db.prepare(
               `UPDATE songLib 
               set songName = ?, artistName = ?, imagePath = ? 
               where songID = ?`, 
          ).run(
               SongName,
               ArtistName, 
               imagePath, 
               songId
          );

          return res.status(200).json({message: 'song updated!'});

     }
     catch(error){
          console.log(error);
          return res.status(500).json({message: 'Internal server error!'})
     }
}

export const loadSongs = (req,res) =>{
    try{
        const offset = Number(req.params.offset);

        const result = db.prepare(`
                    select songID, songName, artistName, duration, imagePath, songPath 
                    from songLib 
                    limit 100 offset ?`
                    ).all(offset);


        if(result.length === 0){
            return res.status(404).json({message : 'No more songs to load!'});
        }

        
        return res.status(200).json({message: 'song have been fetched', songs : result});
    }
    catch(error){
        console.log(error.message);
        console.log(error);

        return res.status(500).json({message: 'Internal server error!'});
    }
}

export const playSong = (req,res) =>{
     try{
          const songP = req.body.songPath;

          if(!songP){
               return res.status(400).json({message : 'Error! empty song sent!'});
          }

          //const songData = db.prepare(`select * from songLib where songID = ?`).get(songId);

          //if(!songData){
          //     return res.status(404).json({message: 'Error! song does not exist!'});
          //}

          
          const songFile = path.resolve(__dirname, '..', '..', songP);

          if(!fs.existsSync(songFile)){
               return res.status(404).json({message: 'Error! Song file missing or corrupt'});
          }

          return res.sendFile(songFile)
     }
     catch(e){
          console.log(e);
          return res.status(500).json({message : 'internal server error!'});
     }
}


export const repairSong = (req,res)=>{
     const songId = req.params.id;
     const file = req.file;

     if(!file){
          return res.status(400).json({
               message:'Error! file is missing!'
          });
     }

     const row = db.prepare(
          `select * 
          from songLib 
          where songID = ?`
     ).get(songId);

     if(!row){
          return res.status(404).json({message: 'Error! song not found'})
     }

     const songPath = path.join('SongFolder', file.filename);

     const result = db.prepare(
          `Update songLib
          set songPath = ?
          where songID = ?`
     ).run(songPath, songId);
     
     if(result.changes === 1){
          return res.status(200).json({message: 'Song has been repaired!'});
     }
     
     return res.status(500).json({message: 'Error! song was not repaired'});
}